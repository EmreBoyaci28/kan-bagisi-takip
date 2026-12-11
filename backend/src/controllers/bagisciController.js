const pool = require('../config/db');

const SORT_MAP = {
  yeni: 'b.olusturulma_tarihi DESC, b.id DESC',
  eski: 'b.olusturulma_tarihi ASC, b.id ASC',
  ad_asc: 'b.ad_soyad ASC, b.id ASC',
  ad_desc: 'b.ad_soyad DESC, b.id DESC',
  sehir_asc: 'b.sehir ASC, b.ad_soyad ASC',
  sehir_desc: 'b.sehir DESC, b.ad_soyad ASC',
  kan_grubu_asc: 'kg.kod ASC, b.ad_soyad ASC',
};

const SELECT_WITH_BLOOD_GROUP = `
  b.id,
  b.kullanici_id,
  b.ad_soyad,
  b.email,
  b.telefon,
  b.dogum_tarihi,
  b.sehir,
  b.kan_grubu_id,
  kg.kod AS kan_grubu_kod,
  kg.aciklama AS kan_grubu_aciklama,
  b.aktif,
  b.notlar,
  b.olusturulma_tarihi,
  b.guncellenme_tarihi
`;

async function getBagiscilar(req, res, next) {
  try {
    const conditions = [];
    const values = [];

    if (req.query.q) {
      values.push(`%${req.query.q.trim()}%`);
      const p = values.length;
      conditions.push(
        `(b.ad_soyad ILIKE $${p} OR b.email ILIKE $${p} OR b.telefon ILIKE $${p} OR b.sehir ILIKE $${p} OR kg.kod ILIKE $${p})`
      );
    }

    if (req.query.kan_grubu_id !== undefined) {
      values.push(req.query.kan_grubu_id);
      conditions.push(`b.kan_grubu_id = $${values.length}`);
    }

    if (req.query.sehir) {
      values.push(req.query.sehir.trim());
      conditions.push(`b.sehir ILIKE $${values.length}`);
    }

    if (req.query.aktif !== undefined) {
      values.push(req.query.aktif === 'true');
      conditions.push(`b.aktif = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const offset = (page - 1) * limit;
    const orderBy = SORT_MAP[req.query.sort] || SORT_MAP.yeni;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM bagiscilar b
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    const dataValues = [...values, limit, offset];
    const { rows } = await pool.query(
      `SELECT ${SELECT_WITH_BLOOD_GROUP}
       FROM bagiscilar b
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      dataValues
    );

    return res.status(200).json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getBagisciById(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ${SELECT_WITH_BLOOD_GROUP}
       FROM bagiscilar b
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       WHERE b.id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Bağışçı bulunamadı.',
      });
    }

    const { rows: bagisGecmisi } = await pool.query(
      `SELECT
         bk.id,
         bk.bagisci_id,
         bk.bagis_noktasi_id,
         bn.ad AS bagis_noktasi_ad,
         bn.sehir AS bagis_noktasi_sehir,
         bn.ilce AS bagis_noktasi_ilce,
         bk.bagis_tarihi,
         bk.miktar_ml,
         bk.durum,
         bk.aciklama,
         bk.olusturulma_tarihi
       FROM bagis_kayitlari bk
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id
       WHERE bk.bagisci_id = $1
       ORDER BY bk.bagis_tarihi DESC, bk.id DESC`,
      [req.params.id]
    );

    return res.status(200).json({
      data: {
        ...rows[0],
        bagis_gecmisi: bagisGecmisi,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function createBagisci(req, res, next) {
  try {
    const {
      ad_soyad: adSoyad,
      email,
      telefon,
      dogum_tarihi: dogumTarihi,
      sehir,
      kan_grubu_id: kanGrubuId,
    } = req.body;
    const aktif = typeof req.body.aktif === 'boolean' ? req.body.aktif : true;
    const notlar = req.body.notlar?.trim() || null;

    const { rows } = await pool.query(
      `WITH inserted AS (
         INSERT INTO bagiscilar
           (kullanici_id, ad_soyad, email, telefon, dogum_tarihi, sehir, kan_grubu_id, aktif, notlar)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING
           id, kullanici_id, ad_soyad, email, telefon, dogum_tarihi, sehir,
           kan_grubu_id, aktif, notlar, olusturulma_tarihi, guncellenme_tarihi
       )
       SELECT ${SELECT_WITH_BLOOD_GROUP}
       FROM inserted b
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id`,
      [
        req.user.id,
        adSoyad,
        email,
        telefon,
        dogumTarihi,
        sehir,
        kanGrubuId,
        aktif,
        notlar,
      ]
    );

    return res.status(201).json({
      message: 'Bağışçı kaydı oluşturuldu.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateBagisci(req, res, next) {
  try {
    const existingResult = await pool.query(
      'SELECT id, kullanici_id FROM bagiscilar WHERE id = $1',
      [req.params.id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Güncellenecek bağışçı bulunamadı.',
      });
    }

    const existing = existingResult.rows[0];
    if (req.user.role !== 'admin' && existing.kullanici_id !== req.user.id) {
      return res.status(403).json({
        message: 'Bu bağışçı kaydını güncelleme yetkiniz bulunmamaktadır.',
      });
    }

    const {
      ad_soyad: adSoyad,
      email,
      telefon,
      dogum_tarihi: dogumTarihi,
      sehir,
      kan_grubu_id: kanGrubuId,
    } = req.body;
    const aktif = typeof req.body.aktif === 'boolean' ? req.body.aktif : null;
    const notlar = req.body.notlar?.trim() || null;

    const { rows } = await pool.query(
      `WITH updated AS (
         UPDATE bagiscilar
         SET ad_soyad = $1,
             email = $2,
             telefon = $3,
             dogum_tarihi = $4,
             sehir = $5,
             kan_grubu_id = $6,
             aktif = COALESCE($7, aktif),
             notlar = $8,
             guncellenme_tarihi = CURRENT_TIMESTAMP
         WHERE id = $9
         RETURNING
           id, kullanici_id, ad_soyad, email, telefon, dogum_tarihi, sehir,
           kan_grubu_id, aktif, notlar, olusturulma_tarihi, guncellenme_tarihi
       )
       SELECT ${SELECT_WITH_BLOOD_GROUP}
       FROM updated b
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id`,
      [
        adSoyad,
        email,
        telefon,
        dogumTarihi,
        sehir,
        kanGrubuId,
        aktif,
        notlar,
        req.params.id,
      ]
    );

    return res.status(200).json({
      message: 'Bağışçı kaydı güncellendi.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteBagisci(req, res, next) {
  try {
    const { rows } = await pool.query(
      'DELETE FROM bagiscilar WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Silinecek bağışçı bulunamadı.',
      });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getBagiscilar,
  getBagisciById,
  createBagisci,
  updateBagisci,
  deleteBagisci,
};