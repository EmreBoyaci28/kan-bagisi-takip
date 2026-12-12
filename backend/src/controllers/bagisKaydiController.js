const pool = require('../config/db');

const SELECT_WITH_RELATIONS = `
  bk.id,
  bk.bagisci_id,
  b.ad_soyad AS bagisci_ad_soyad,
  b.kan_grubu_id,
  kg.kod AS kan_grubu_kod,
  bk.bagis_noktasi_id,
  bn.ad AS bagis_noktasi_ad,
  bn.sehir AS bagis_noktasi_sehir,
  bn.ilce AS bagis_noktasi_ilce,
  bk.bagis_tarihi,
  bk.miktar_ml,
  bk.durum,
  bk.aciklama,
  bk.olusturulma_tarihi
`;

async function getBagisKayitlari(req, res, next) {
  try {
    const conditions = [];
    const values = [];

    if (req.query.q) {
      values.push(`%${req.query.q.trim()}%`);
      const p = values.length;
      conditions.push(
        `(b.ad_soyad ILIKE $${p} OR b.email ILIKE $${p} OR bn.ad ILIKE $${p} OR bn.sehir ILIKE $${p} OR bk.aciklama ILIKE $${p})`
      );
    }

    if (req.query.bagisci_id !== undefined) {
      values.push(req.query.bagisci_id);
      conditions.push(`bk.bagisci_id = $${values.length}`);
    }

    if (req.query.bagis_noktasi_id !== undefined) {
      values.push(req.query.bagis_noktasi_id);
      conditions.push(`bk.bagis_noktasi_id = $${values.length}`);
    }

    if (req.query.durum) {
      values.push(req.query.durum);
      conditions.push(`bk.durum = $${values.length}`);
    }

    if (req.query.baslangic_tarihi) {
      values.push(req.query.baslangic_tarihi);
      conditions.push(`bk.bagis_tarihi::date >= $${values.length}::date`);
    }

    if (req.query.bitis_tarihi) {
      values.push(req.query.bitis_tarihi);
      conditions.push(`bk.bagis_tarihi::date <= $${values.length}::date`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM bagis_kayitlari bk
       LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id
       ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    const { rows } = await pool.query(
      `SELECT ${SELECT_WITH_RELATIONS}
       FROM bagis_kayitlari bk
       LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id
       ${whereClause}
       ORDER BY bk.bagis_tarihi DESC, bk.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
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

async function getBagisKaydiById(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ${SELECT_WITH_RELATIONS}
       FROM bagis_kayitlari bk
       LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id
       WHERE bk.id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Bağış kaydı bulunamadı.',
      });
    }

    return res.status(200).json({ data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function createBagisKaydi(req, res, next) {
  try {
    const {
      bagisci_id: bagisciId,
      bagis_noktasi_id: bagisNoktasiId,
    } = req.body;
    const bagisTarihi =
      req.body.bagis_tarihi || new Date().toISOString().slice(0, 10);
    const miktarMl = req.body.miktar_ml ?? 450;
    const durum = req.body.durum || 'planlandi';
    const aciklama = req.body.aciklama ? req.body.aciklama.trim() : null;

    const { rows } = await pool.query(
      `WITH inserted AS (
         INSERT INTO bagis_kayitlari
           (bagisci_id, bagis_noktasi_id, bagis_tarihi, miktar_ml, durum, aciklama)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING
           id, bagisci_id, bagis_noktasi_id, bagis_tarihi, miktar_ml,
           durum, aciklama, olusturulma_tarihi
       )
       SELECT ${SELECT_WITH_RELATIONS}
       FROM inserted bk
       LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id`,
      [bagisciId, bagisNoktasiId, bagisTarihi, miktarMl, durum, aciklama]
    );

    return res.status(201).json({
      message: 'Bağış kaydı oluşturuldu.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateBagisKaydi(req, res, next) {
  try {
    const existing = await pool.query(
      'SELECT id FROM bagis_kayitlari WHERE id = $1',
      [req.params.id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        message: 'Güncellenecek bağış kaydı bulunamadı.',
      });
    }

    const allowedFields = [
      'bagisci_id',
      'bagis_noktasi_id',
      'bagis_tarihi',
      'miktar_ml',
      'durum',
      'aciklama',
    ];
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        let value = req.body[field];
        if (field === 'aciklama') {
          value =
            value === null || value === '' ? null : String(value).trim();
        }
        values.push(value);
        updates.push(`${field} = $${values.length}`);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({
        message: 'Güncellenecek en az bir alan gönderilmelidir.',
      });
    }

    values.push(req.params.id);

    const { rows } = await pool.query(
      `WITH updated AS (
         UPDATE bagis_kayitlari
         SET ${updates.join(', ')}
         WHERE id = $${values.length}
         RETURNING
           id, bagisci_id, bagis_noktasi_id, bagis_tarihi, miktar_ml,
           durum, aciklama, olusturulma_tarihi
       )
       SELECT ${SELECT_WITH_RELATIONS}
       FROM updated bk
       LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
       LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
       LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id`,
      values
    );

    return res.status(200).json({
      message: 'Bağış kaydı güncellendi.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteBagisKaydi(req, res, next) {
  try {
    const { rows } = await pool.query(
      'DELETE FROM bagis_kayitlari WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Silinecek bağış kaydı bulunamadı.',
      });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getBagisKayitlari,
  getBagisKaydiById,
  createBagisKaydi,
  updateBagisKaydi,
  deleteBagisKaydi,
};