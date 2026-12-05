const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const demoUsers = [
  {
    ad_soyad: 'Sistem Yöneticisi',
    email: 'admin@kanbagisi.local',
    password: 'Admin123!',
    role: 'admin',
  },
  {
    ad_soyad: 'Ayşe Yılmaz',
    email: 'user@kanbagisi.local',
    password: 'User123!',
    role: 'user',
  },
];

async function seedUsers() {
  try {
    for (const user of demoUsers) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await pool.query(
        `INSERT INTO users (ad_soyad, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [user.ad_soyad, user.email, passwordHash, user.role]
      );
    }

    const { rows } = await pool.query(
      'SELECT id, ad_soyad, email, role FROM users ORDER BY id'
    );
    console.table(rows);
    console.log('Demo kullanicilar hazir.');
  } catch (err) {
    console.error('Kullanici ekleme hatasi:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedUsers();