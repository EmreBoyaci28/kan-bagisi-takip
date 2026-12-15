const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

const uniqueTag = Date.now();
const registeredUserEmail = `jest.reg.${uniqueTag}@example.com`;
const userBagisciEmail = `jest.user.${uniqueTag}@example.com`;
const adminBagisciEmail = `jest.admin.${uniqueTag}@example.com`;
const testNoktaAd = `Jest Bagis Noktasi ${uniqueTag}`;

let adminToken;
let userToken;
let userId;
let kanGrubuId;
let createdNoktaId;
let userBagisciId;
let adminBagisciId;
let createdKayitId;

beforeAll(async () => {
  const [adminLogin, userLogin] = await Promise.all([
    request(app).post('/api/auth/login').send({
      email: 'admin@kanbagisi.local',
      password: 'Admin123!',
    }),
    request(app).post('/api/auth/login').send({
      email: 'user@kanbagisi.local',
      password: 'User123!',
    }),
  ]);

  expect(adminLogin.status).toBe(200);
  expect(userLogin.status).toBe(200);

  adminToken = adminLogin.body.token;
  userToken = userLogin.body.token;
  userId = userLogin.body.user.id;

  const kgRes = await request(app)
    .get('/api/kan-gruplari')
    .set('Authorization', `Bearer ${adminToken}`);

  expect(kgRes.status).toBe(200);
  expect(kgRes.body.data.length).toBeGreaterThan(0);
  kanGrubuId = kgRes.body.data[0].id;
});

afterAll(async () => {
  try {
    if (createdKayitId) {
      await pool.query('DELETE FROM bagis_kayitlari WHERE id = $1', [createdKayitId]);
    }

    const bagisciIds = [userBagisciId, adminBagisciId].filter(Boolean);
    if (bagisciIds.length > 0) {
      await pool.query(
        'DELETE FROM bagis_kayitlari WHERE bagisci_id = ANY($1::int[])',
        [bagisciIds]
      );
      await pool.query('DELETE FROM bagiscilar WHERE id = ANY($1::int[])', [bagisciIds]);
    }

    if (createdNoktaId) {
      await pool.query('DELETE FROM bagis_kayitlari WHERE bagis_noktasi_id = $1', [
        createdNoktaId,
      ]);
      await pool.query('DELETE FROM bagis_noktalari WHERE id = $1', [createdNoktaId]);
    }

    await pool.query('DELETE FROM kullanicilar WHERE email = $1', [registeredUserEmail]);
  } finally {
    await pool.end();
  }
});

describe('Sistem ve Dokümantasyon', () => {
  test('GET /api/health -> 200 ve veritabanı bağlı dönmeli', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('bagli');
  });

  test('GET /api-docs.json -> OpenAPI 3.0.3 şeması dönmeli', async () => {
    const res = await request(app).get('/api-docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/api/bagiscilar']).toBeDefined();
    expect(res.body.paths['/api/istatistikler']).toBeDefined();
  });

  test('Olmayan rota 404 dönmeli', async () => {
    const res = await request(app).get('/api/bu-rota-yok');
    expect(res.status).toBe(404);
  });
});

describe('Kimlik Doğrulama (/api/auth)', () => {
  test('POST /api/auth/register -> yeni kullanıcı oluşturmalı (201), tekrarında 409', async () => {
    const payload = {
      ad_soyad: 'Jest Test Kullanici',
      email: registeredUserEmail,
      password: 'TestSifre123!',
    };

    const res = await request(app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(registeredUserEmail);
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password_hash).toBeUndefined();

    const dup = await request(app).post('/api/auth/register').send(payload);
    expect(dup.status).toBe(409);
  });

  test('POST /api/auth/login -> yanlış şifre 401 dönmeli', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@kanbagisi.local',
      password: 'YanlisSifre!',
    });

    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me -> tokensiz 401, tokenlı 200 ve password_hash gizli olmalı', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(auth.status).toBe(200);
    expect(auth.body.user.email).toBe('admin@kanbagisi.local');
    expect(auth.body.user.password_hash).toBeUndefined();
  });
});

describe('Kan Grupları ve Bağış Noktaları', () => {
  test('GET /api/kan-gruplari -> tokensiz 401, tokenlı liste dönmeli', async () => {
    const unauth = await request(app).get('/api/kan-gruplari');
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get('/api/kan-gruplari')
      .set('Authorization', `Bearer ${userToken}`);

    expect(auth.status).toBe(200);
    expect(Array.isArray(auth.body.data)).toBe(true);
    expect(auth.body.data.length).toBeGreaterThan(0);
  });

  test('Bağış noktası CRUD -> user POST 403, admin POST 201, çakışma 409, PUT 200', async () => {
    const payload = {
      ad: testNoktaAd,
      sehir: 'Tekirdag',
      ilce: 'Corlu',
      adres: 'Test Bulvari No 42',
      telefon: '02821234567',
      calisma_saatleri: '09:00-17:00',
    };

    const forbidden = await request(app)
      .post('/api/bagis-noktalari')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post('/api/bagis-noktalari')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    createdNoktaId = created.body.data.id;

    const dup = await request(app)
      .post('/api/bagis-noktalari')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(dup.status).toBe(409);

    const list = await request(app)
      .get('/api/bagis-noktalari')
      .query({ sehir: 'Tekirdag' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((n) => n.id === createdNoktaId)).toBe(true);

    const updated = await request(app)
      .put(`/api/bagis-noktalari/${createdNoktaId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, aktif: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.aktif).toBe(false);
  });
});

describe('Bağışçılar CRUD, Arama ve Sahiplik', () => {
  test('POST, çakışma (409), sahiplik kontrolü (403), arama/sayfalama ve detay', async () => {
    const userPayload = {
      ad_soyad: 'Jest User Bagisci',
      email: userBagisciEmail,
      telefon: '05551112233',
      dogum_tarihi: '1999-05-10',
      sehir: 'Tekirdag',
      kan_grubu_id: kanGrubuId,
    };

    const userCreated = await request(app)
      .post('/api/bagiscilar')
      .set('Authorization', `Bearer ${userToken}`)
      .send(userPayload);
    expect(userCreated.status).toBe(201);
    expect(userCreated.body.data.kullanici_id).toBe(userId);
    userBagisciId = userCreated.body.data.id;

    const adminPayload = {
      ad_soyad: 'Jest Admin Bagisci',
      email: adminBagisciEmail,
      telefon: '05554445566',
      dogum_tarihi: '1995-03-20',
      sehir: 'Istanbul',
      kan_grubu_id: kanGrubuId,
    };

    const adminCreated = await request(app)
      .post('/api/bagiscilar')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(adminPayload);
    expect(adminCreated.status).toBe(201);
    adminBagisciId = adminCreated.body.data.id;

    const dup = await request(app)
      .post('/api/bagiscilar')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...adminPayload, ad_soyad: 'Cakisacak Kayit' });
    expect(dup.status).toBe(409);

    const otherPut = await request(app)
      .put(`/api/bagiscilar/${adminBagisciId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ ...adminPayload, ad_soyad: 'Yetkisiz Degisim' });
    expect(otherPut.status).toBe(403);

    const ownPut = await request(app)
      .put(`/api/bagiscilar/${userBagisciId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ ...userPayload, ad_soyad: 'Jest User Guncel', aktif: false });
    expect(ownPut.status).toBe(200);
    expect(ownPut.body.data.aktif).toBe(false);

    const search = await request(app)
      .get('/api/bagiscilar')
      .query({ q: 'Jest', page: 1, limit: 5, sort: 'ad_asc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(search.status).toBe(200);
    expect(search.body.data.length).toBeGreaterThanOrEqual(2);
    expect(search.body.pagination.total).toBeGreaterThanOrEqual(2);

    const detail = await request(app)
      .get(`/api/bagiscilar/${userBagisciId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(detail.status).toBe(200);
    expect(Array.isArray(detail.body.data.bagis_gecmisi)).toBe(true);

    const forbiddenDelete = await request(app)
      .delete(`/api/bagiscilar/${userBagisciId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbiddenDelete.status).toBe(403);
  });
});

describe('Bağış Kayıtları ve İstatistikler', () => {
  test('Bağış kaydı yetkilendirme, doğrulama (400), PATCH ve DELETE (204)', async () => {
    const payload = {
      bagisci_id: userBagisciId,
      bagis_noktasi_id: createdNoktaId,
      bagis_tarihi: '2026-12-20',
      miktar_ml: 450,
      durum: 'planlandi',
      aciklama: 'Jest test bagisi',
    };

    const forbidden = await request(app)
      .post('/api/bagis-kayitlari')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(forbidden.status).toBe(403);

    const invalid = await request(app)
      .post('/api/bagis-kayitlari')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, miktar_ml: 900 });
    expect(invalid.status).toBe(400);

    const created = await request(app)
      .post('/api/bagis-kayitlari')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    createdKayitId = created.body.data.id;

    const patched = await request(app)
      .patch(`/api/bagis-kayitlari/${createdKayitId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ durum: 'tamamlandi', miktar_ml: 500 });
    expect(patched.status).toBe(200);
    expect(patched.body.data.durum).toBe('tamamlandi');
    expect(patched.body.data.miktar_ml).toBe(500);

    const forbiddenDelete = await request(app)
      .delete(`/api/bagis-kayitlari/${createdKayitId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbiddenDelete.status).toBe(403);

    const deleted = await request(app)
      .delete(`/api/bagis-kayitlari/${createdKayitId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);
    createdKayitId = null;
  });

  test('GET /api/istatistikler -> özet ve dağılımlar dönmeli', async () => {
    const unauth = await request(app).get('/api/istatistikler');
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get('/api/istatistikler')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.ozet).toBeDefined();
    expect(Array.isArray(res.body.data.kan_grubu_dagilimi)).toBe(true);
    expect(Array.isArray(res.body.data.durum_dagilimi)).toBe(true);
    expect(Array.isArray(res.body.data.sehir_dagilimi)).toBe(true);
    expect(Array.isArray(res.body.data.son_bagislar)).toBe(true);
  });

  test('Admin ile test bağışçıları ve bağış noktası silinebilmeli (204)', async () => {
    const d1 = await request(app)
      .delete(`/api/bagiscilar/${userBagisciId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    const d2 = await request(app)
      .delete(`/api/bagiscilar/${adminBagisciId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    const d3 = await request(app)
      .delete(`/api/bagis-noktalari/${createdNoktaId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(d1.status).toBe(204);
    expect(d2.status).toBe(204);
    expect(d3.status).toBe(204);

    userBagisciId = null;
    adminBagisciId = null;
    createdNoktaId = null;
  });
});