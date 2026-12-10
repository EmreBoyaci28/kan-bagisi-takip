const pool = require('../config/db');

const SELECT_FIELDS = `
  id,
  ad,
  sehir,
  ilce,
  adres,
  telefon,
  calisma_saatleri,
  aktif,
  olusturulma_tarihi
`;

async function getBagisNoktalari(req, res, next) {
  try {
    const conditions = [];
    const values = [];

    if (req.query.sehir) {
      values.push(req.query.sehir.trim());
      conditions.push(`sehir ILIKE $${values.length}`);
    }

    if (req.query.aktif !== undefined) {
      values.push(req.query.aktif === 'true');
      conditions.push(`aktif = $${values.length}`);
    }

    if (req.query.q) {
      values.push(`%${req.query.q.trim()}%`);
      const p = values.length;
      conditions.push(
        `(ad ILIKE $${p} OR sehir ILIKE $${p} OR ilce ILIKE $${p} OR adres ILIKE $${p})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT ${SELECT_FIELDS}
       FROM bagis_noktalari
       ${whereClause}
       ORDER BY sehir ASC, ad ASC`,
      values
    );

    return res.status(200).json({ data: rows });
  } catch (err) {
    return next(err);
  }
}

async function getBagisNoktasiById(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ${SELECT_FIELDS}
       FROM bagis_noktalari
       WHERE id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Bağış noktası bulunamadı.',
      });
    }

    return res.status(200).json({ data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function createBagisNoktasi(req, res, next) {
  try {
    const { ad, sehir, ilce, adres } = req.body;
    const telefon = req.body.telefon?.trim() || null;
    const calismaSaatleri = req.body.calisma_saatleri?.trim() || null;
    const aktif = typeof req.body.aktif === 'boolean' ? req.body.aktif : true;

    const { rows } = await pool.query(
      `INSERT INTO bagis_noktalari
         (ad, sehir, ilce, adres, telefon, calisma_saatleri, aktif)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${SELECT_FIELDS}`,
      [ad, sehir, ilce, adres, telefon, calismaSaatleri, aktif]
    );

    return res.status(201).json({
      message: 'Bağış noktası oluşturuldu.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateBagisNoktasi(req, res, next) {
  try {
    const { ad, sehir, ilce, adres } = req.body;
    const telefon = req.body.telefon?.trim() || null;
    const calismaSaatleri = req.body.calisma_saatleri?.trim() || null;
    const aktif = typeof req.body.aktif === 'boolean' ? req.body.aktif : null;

    const { rows } = await pool.query(
      `UPDATE bagis_noktalari
       SET ad = $1,
           sehir = $2,
           ilce = $3,
           adres = $4,
           telefon = $5,
           calisma_saatleri = $6,
           aktif = COALESCE($7, aktif)
       WHERE id = $8
       RETURNING ${SELECT_FIELDS}`,
      [ad, sehir, ilce, adres, telefon, calismaSaatleri, aktif, req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Güncellenecek bağış noktası bulunamadı.',
      });
    }

    return res.status(200).json({
      message: 'Bağış noktası güncellendi.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteBagisNoktasi(req, res, next) {
  try {
    const { rows } = await pool.query(
      'DELETE FROM bagis_noktalari WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Silinecek bağış noktası bulunamadı.',
      });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getBagisNoktalari,
  getBagisNoktasiById,
  createBagisNoktasi,
  updateBagisNoktasi,
  deleteBagisNoktasi,
};