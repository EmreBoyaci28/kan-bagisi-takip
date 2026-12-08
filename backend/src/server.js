const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const pool = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, async () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
  console.log(`Sağlık kontrolü: http://localhost:${PORT}/api/health`);

  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL bağlantısı başarılı.');
  } catch (err) {
    console.error('PostgreSQL bağlantı hatası:', err.message);
  }
});

function shutdown(signal) {
  console.log(`\n${signal} alındı, sunucu kapatılıyor...`);
  server.close(async () => {
    try {
      await pool.end();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));