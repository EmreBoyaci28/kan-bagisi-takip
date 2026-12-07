const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    const err = new Error('JWT_SECRET ortam değişkeni tanımlı değil.');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      id: user.id,
      ad_soyad: user.ad_soyad,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

async function register(req, res, next) {
  try {
    const adSoyad = req.body.ad_soyad.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'Bu e-posta adresi zaten kayıtlı.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await pool.query(
      `INSERT INTO users (ad_soyad, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, ad_soyad, email, role`,
      [adSoyad, email, passwordHash]
    );

    const user = rows[0];
    const token = createToken(user);

    return res.status(201).json({
      message: 'Kayıt başarılı.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const { rows } = await pool.query(
      `SELECT id, ad_soyad, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: 'E-posta veya şifre hatalı.',
      });
    }

    const userRow = rows[0];
    const isPasswordValid = await bcrypt.compare(password, userRow.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'E-posta veya şifre hatalı.',
      });
    }

    const user = {
      id: userRow.id,
      ad_soyad: userRow.ad_soyad,
      email: userRow.email,
      role: userRow.role,
    };
    const token = createToken(user);

    return res.status(200).json({
      message: 'Giriş başarılı.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const { rows } = await pool.query(
      'SELECT id, ad_soyad, email, role FROM users WHERE id = $1',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Kullanıcı bulunamadı.',
      });
    }

    return res.status(200).json({
      user: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  me,
};