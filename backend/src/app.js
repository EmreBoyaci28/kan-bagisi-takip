const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');

const pool = require('./config/db');
const swaggerSpec = require('./config/swagger');
const authRoutes = require('./routes/authRoutes');
const kanGrubuRoutes = require('./routes/kanGrubuRoutes');
const bagisNoktasiRoutes = require('./routes/bagisNoktasiRoutes');
const bagisciRoutes = require('./routes/bagisciRoutes');
const bagisKaydiRoutes = require('./routes/bagisKaydiRoutes');
const istatistikRoutes = require('./routes/istatistikRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Güvenlik başlıkları
app.use(helmet());

// CORS ayarları (.env içindeki CORS_ORIGIN virgülle ayrılmış birden fazla adresi de destekler)
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Bu kaynaktan erişime (CORS) izin verilmiyor.');
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  })
);

// İstek gövdesi ayrıştırma ve boyut sınırı
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Hız sınırlama (Jest test ortamında devre dışı)
const skipInTest = () => process.env.NODE_ENV === 'test';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    message: 'Çok fazla istek gönderildi. Lütfen biraz sonra tekrar deneyin.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    message:
      'Çok fazla giriş/kayıt denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.',
  },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Ana karşılama ve sağlık kontrolü
app.get('/', (req, res) => {
  return res.status(200).json({
    message: 'Kan Bağışı Gönüllü Takip Sistemi API çalışıyor.',
    health: '/api/health',
    docs: '/api-docs',
    openapi: '/api-docs.json',
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      status: 'ok',
      database: 'bagli',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      status: 'error',
      database: 'baglanti_hatasi',
      message: 'Veritabanı bağlantısı kurulamadı.',
      timestamp: new Date().toISOString(),
    });
  }
});

// OpenAPI / Swagger dokümantasyonu
app.get('/api-docs.json', (req, res) => {
  return res.status(200).json(swaggerSpec);
});

app.use(
  '/api-docs',
  (req, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:"
    );
    return next();
  },
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: 'Kan Bağışı Takip API Dokümantasyonu',
  })
);

// Rotalar
app.use('/api/auth', authRoutes);
app.use('/api/kan-gruplari', kanGrubuRoutes);
app.use('/api/bagis-noktalari', bagisNoktasiRoutes);
app.use('/api/bagiscilar', bagisciRoutes);
app.use('/api/bagis-kayitlari', bagisKaydiRoutes);
app.use('/api/istatistikler', istatistikRoutes);

// 404 ve merkezi hata yakalayıcı
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;