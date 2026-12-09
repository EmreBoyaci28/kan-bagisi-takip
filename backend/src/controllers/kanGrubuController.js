const pool = require('../config/db');

async function getKanGruplari(req, res, next) {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM kan_gruplari ORDER BY id ASC'
    );

    return res.status(200).json({
      data: rows,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getKanGruplari,
};
