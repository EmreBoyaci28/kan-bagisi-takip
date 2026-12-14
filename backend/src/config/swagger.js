const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const port = Number(process.env.PORT) || 5000;

const errorResponses = {
  BadRequest: {
    description: 'Doğrulama veya istek hatası (400)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  Unauthorized: {
    description: 'Token eksik veya geçersiz (401)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  Forbidden: {
    description: 'Bu işlem için yetkiniz yok (403)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  NotFound: {
    description: 'Kayıt bulunamadı (404)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  Conflict: {
    description: 'Tekil alan veya ilişkili kayıt çakışması (409)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
};

const idPathParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
  description: 'Kayıt ID değeri',
};

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Kan Bağışı Gönüllü Takip Sistemi API',
    version: '1.0.0',
    description:
      'Node.js, Express ve PostgreSQL tabanlı Kan Bağışı Gönüllü Takip Sistemi REST API dokümantasyonu. Korumalı uç noktaları denemek için önce `/api/auth/login` ile token alıp sağ üstteki **Authorize** butonuna yalnızca token değerini yapıştırın.',
  },
  servers: [
    {
      url: `http://localhost:${port}`,
      description: 'Yerel geliştirme sunucusu',
    },
  ],
  tags: [
    { name: 'Sistem', description: 'Sağlık ve servis durumu kontrolü' },
    { name: 'Kimlik Doğrulama', description: 'Kayıt, giriş ve profil' },
    { name: 'Kan Grupları', description: 'Kan grubu referans listesi' },
    { name: 'Bağış Noktaları', description: 'Bağış merkezi CRUD işlemleri' },
    { name: 'Bağışçılar', description: 'Gönüllü bağışçı CRUD, arama ve sayfalama' },
    { name: 'Bağış Kayıtları', description: 'Bağış randevu/tamamlanma kayıtları' },
    { name: 'İstatistikler', description: 'Özet metrikler ve dağılımlar' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'İstek işlenirken hata oluştu.' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'Geçerli bir e-posta adresi girin.' },
              },
            },
          },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 24 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          ad_soyad: { type: 'string', example: 'Sistem Yöneticisi' },
          email: { type: 'string', format: 'email', example: 'admin@kanbagisi.local' },
          role: { type: 'string', enum: ['admin', 'user'], example: 'admin' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['ad_soyad', 'email', 'password'],
        properties: {
          ad_soyad: { type: 'string', example: 'Ayşe Yılmaz' },
          email: { type: 'string', format: 'email', example: 'ayse@ornek.local' },
          password: { type: 'string', format: 'password', example: 'GucluSifre123!' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@kanbagisi.local' },
          password: { type: 'string', format: 'password', example: 'Admin123!' },
        },
      },
      KanGrubu: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          kod: { type: 'string', example: 'A+' },
          aciklama: { type: 'string', example: 'A Rh Pozitif' },
        },
      },
      BagisNoktasi: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          ad: { type: 'string', example: 'Çorlu Kızılay Kan Merkezi' },
          sehir: { type: 'string', example: 'Tekirdağ' },
          ilce: { type: 'string', example: 'Çorlu' },
          adres: { type: 'string', example: 'Örnek Bulvarı No 10' },
          telefon: { type: 'string', nullable: true, example: '02820000000' },
          calisma_saatleri: { type: 'string', nullable: true, example: '09:00-17:00' },
          aktif: { type: 'boolean', example: true },
          olusturulma_tarihi: { type: 'string', format: 'date-time' },
        },
      },
      BagisNoktasiInput: {
        type: 'object',
        required: ['ad', 'sehir', 'ilce', 'adres'],
        properties: {
          ad: { type: 'string', minLength: 2, maxLength: 100 },
          sehir: { type: 'string', minLength: 2, maxLength: 50 },
          ilce: { type: 'string', minLength: 2, maxLength: 50 },
          adres: { type: 'string', minLength: 5, maxLength: 255 },
          telefon: { type: 'string', nullable: true, maxLength: 20 },
          calisma_saatleri: { type: 'string', nullable: true, maxLength: 100 },
          aktif: { type: 'boolean', default: true },
        },
      },
      Bagisci: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          kullanici_id: { type: 'integer', example: 2 },
          ad_soyad: { type: 'string', example: 'Mehmet Demir' },
          email: { type: 'string', format: 'email', example: 'mehmet@ornek.local' },
          telefon: { type: 'string', example: '05551112233' },
          dogum_tarihi: { type: 'string', format: 'date', example: '1999-05-10' },
          sehir: { type: 'string', example: 'Tekirdağ' },
          kan_grubu_id: { type: 'integer', example: 1 },
          kan_grubu_kod: { type: 'string', example: 'A+' },
          kan_grubu_aciklama: { type: 'string', example: 'A Rh Pozitif' },
          aktif: { type: 'boolean', example: true },
          notlar: { type: 'string', nullable: true },
          olusturulma_tarihi: { type: 'string', format: 'date-time' },
          guncellenme_tarihi: { type: 'string', format: 'date-time' },
        },
      },
      BagisciInput: {
        type: 'object',
        required: ['ad_soyad', 'email', 'telefon', 'dogum_tarihi', 'sehir', 'kan_grubu_id'],
        properties: {
          ad_soyad: { type: 'string', minLength: 2, maxLength: 100 },
          email: { type: 'string', format: 'email', maxLength: 150 },
          telefon: { type: 'string', minLength: 7, maxLength: 20 },
          dogum_tarihi: { type: 'string', format: 'date', example: '1999-05-10' },
          sehir: { type: 'string', minLength: 2, maxLength: 50 },
          kan_grubu_id: { type: 'integer', minimum: 1 },
          aktif: { type: 'boolean', default: true },
          notlar: { type: 'string', nullable: true, maxLength: 500 },
        },
      },
      BagisKaydi: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          bagisci_id: { type: 'integer', example: 1 },
          bagisci_ad_soyad: { type: 'string', example: 'Mehmet Demir' },
          kan_grubu_id: { type: 'integer', example: 1 },
          kan_grubu_kod: { type: 'string', example: 'A+' },
          bagis_noktasi_id: { type: 'integer', example: 1 },
          bagis_noktasi_ad: { type: 'string', example: 'Çorlu Kızılay Kan Merkezi' },
          bagis_noktasi_sehir: { type: 'string', example: 'Tekirdağ' },
          bagis_noktasi_ilce: { type: 'string', example: 'Çorlu' },
          bagis_tarihi: { type: 'string', format: 'date', example: '2026-12-25' },
          miktar_ml: { type: 'integer', minimum: 200, maximum: 600, example: 450 },
          durum: { type: 'string', enum: ['planlandi', 'tamamlandi', 'iptal'], example: 'planlandi' },
          aciklama: { type: 'string', nullable: true },
          olusturulma_tarihi: { type: 'string', format: 'date-time' },
        },
      },
      BagisKaydiCreateInput: {
        type: 'object',
        required: ['bagisci_id', 'bagis_noktasi_id'],
        properties: {
          bagisci_id: { type: 'integer', minimum: 1 },
          bagis_noktasi_id: { type: 'integer', minimum: 1 },
          bagis_tarihi: { type: 'string', format: 'date', example: '2026-12-25' },
          miktar_ml: { type: 'integer', minimum: 200, maximum: 600, default: 450 },
          durum: { type: 'string', enum: ['planlandi', 'tamamlandi', 'iptal'], default: 'planlandi' },
          aciklama: { type: 'string', nullable: true, maxLength: 500 },
        },
      },
      BagisKaydiPatchInput: {
        type: 'object',
        properties: {
          bagisci_id: { type: 'integer', minimum: 1 },
          bagis_noktasi_id: { type: 'integer', minimum: 1 },
          bagis_tarihi: { type: 'string', format: 'date', example: '2026-12-25' },
          miktar_ml: { type: 'integer', minimum: 200, maximum: 600 },
          durum: { type: 'string', enum: ['planlandi', 'tamamlandi', 'iptal'] },
          aciklama: { type: 'string', nullable: true, maxLength: 500 },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistem'],
        summary: 'API ve veritabanı sağlık kontrolü',
        responses: {
          200: { description: 'Sunucu ve PostgreSQL bağlantısı sağlıklı' },
          503: { description: 'Veritabanı bağlantısı kurulamadı' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Kimlik Doğrulama'],
        summary: 'Yeni kullanıcı kaydı',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } },
          },
        },
        responses: {
          201: { description: 'Kullanıcı oluşturuldu' },
          400: errorResponses.BadRequest,
          409: errorResponses.Conflict,
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Kimlik Doğrulama'],
        summary: 'Giriş yap ve JWT al',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } },
          },
        },
        responses: {
          200: {
            description: 'Giriş başarılı',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string' },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Kimlik Doğrulama'],
        summary: 'Oturum açan kullanıcı bilgisi',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Kullanıcı bilgisi döndürüldü',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: errorResponses.Unauthorized,
        },
      },
    },
    '/api/kan-gruplari': {
      get: {
        tags: ['Kan Grupları'],
        summary: 'Tüm kan gruplarını listele',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Kan grupları listesi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/KanGrubu' },
                    },
                  },
                },
              },
            },
          },
          401: errorResponses.Unauthorized,
        },
      },
    },
    '/api/bagis-noktalari': {
      get: {
        tags: ['Bağış Noktaları'],
        summary: 'Bağış noktalarını listele ve filtrele',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Ad, şehir, ilçe veya adres araması' },
          { name: 'sehir', in: 'query', schema: { type: 'string' }, description: 'Şehir filtresi' },
          { name: 'aktif', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        ],
        responses: {
          200: {
            description: 'Bağış noktaları listesi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/BagisNoktasi' } },
                  },
                },
              },
            },
          },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
        },
      },
      post: {
        tags: ['Bağış Noktaları'],
        summary: 'Yeni bağış noktası ekle (sadece admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisNoktasiInput' } },
          },
        },
        responses: {
          201: { description: 'Bağış noktası oluşturuldu' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          409: errorResponses.Conflict,
        },
      },
    },
    '/api/bagis-noktalari/{id}': {
      get: {
        tags: ['Bağış Noktaları'],
        summary: 'Bağış noktası detayı',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          200: { description: 'Bağış noktası detayı' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          404: errorResponses.NotFound,
        },
      },
      put: {
        tags: ['Bağış Noktaları'],
        summary: 'Bağış noktasını güncelle (sadece admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisNoktasiInput' } },
          },
        },
        responses: {
          200: { description: 'Bağış noktası güncellendi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
          409: errorResponses.Conflict,
        },
      },
      delete: {
        tags: ['Bağış Noktaları'],
        summary: 'Bağış noktasını sil (sadece admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          204: { description: 'Başarıyla silindi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
          409: errorResponses.Conflict,
        },
      },
    },
    '/api/bagiscilar': {
      get: {
        tags: ['Bağışçılar'],
        summary: 'Bağışçıları ara, filtrele, sırala ve sayfala',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Ad, e-posta, telefon, şehir veya kan grubu' },
          { name: 'kan_grubu_id', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'sehir', in: 'query', schema: { type: 'string' } },
          { name: 'aktif', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
          {
            name: 'sort',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['yeni', 'eski', 'ad_asc', 'ad_desc', 'sehir_asc', 'sehir_desc', 'kan_grubu_asc'],
              default: 'yeni',
            },
          },
        ],
        responses: {
          200: {
            description: 'Sayfalanmış bağışçı listesi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Bagisci' } },
                    pagination: { $ref: '#/components/schemas/Pagination' },
                  },
                },
              },
            },
          },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
        },
      },
      post: {
        tags: ['Bağışçılar'],
        summary: 'Yeni bağışçı ekle',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisciInput' } },
          },
        },
        responses: {
          201: { description: 'Bağışçı oluşturuldu' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          409: errorResponses.Conflict,
        },
      },
    },
    '/api/bagiscilar/{id}': {
      get: {
        tags: ['Bağışçılar'],
        summary: 'Bağışçı detayı ve bağış geçmişi',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          200: { description: 'Bağışçı detayı' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          404: errorResponses.NotFound,
        },
      },
      put: {
        tags: ['Bağışçılar'],
        summary: 'Bağışçı güncelle (kayıt sahibi veya admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisciInput' } },
          },
        },
        responses: {
          200: { description: 'Bağışçı güncellendi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
          409: errorResponses.Conflict,
        },
      },
      delete: {
        tags: ['Bağışçılar'],
        summary: 'Bağışçı sil (sadece admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          204: { description: 'Başarıyla silindi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
          409: errorResponses.Conflict,
        },
      },
    },
    '/api/bagis-kayitlari': {
      get: {
        tags: ['Bağış Kayıtları'],
        summary: 'Bağış kayıtlarını listele ve filtrele',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'bagisci_id', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'bagis_noktasi_id', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'durum', in: 'query', schema: { type: 'string', enum: ['planlandi', 'tamamlandi', 'iptal'] } },
          { name: 'baslangic_tarihi', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'bitis_tarihi', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: {
          200: {
            description: 'Sayfalanmış bağış kayıtları listesi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/BagisKaydi' } },
                    pagination: { $ref: '#/components/schemas/Pagination' },
                  },
                },
              },
            },
          },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
        },
      },
      post: {
        tags: ['Bağış Kayıtları'],
        summary: 'Yeni bağış kaydı ekle (sadece admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisKaydiCreateInput' } },
          },
        },
        responses: {
          201: { description: 'Bağış kaydı oluşturuldu' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
        },
      },
    },
    '/api/bagis-kayitlari/{id}': {
      get: {
        tags: ['Bağış Kayıtları'],
        summary: 'Bağış kaydı detayı',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          200: { description: 'Bağış kaydı detayı' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          404: errorResponses.NotFound,
        },
      },
      patch: {
        tags: ['Bağış Kayıtları'],
        summary: 'Bağış kaydını kısmi güncelle (sadece admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BagisKaydiPatchInput' } },
          },
        },
        responses: {
          200: { description: 'Bağış kaydı güncellendi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
        },
      },
      delete: {
        tags: ['Bağış Kayıtları'],
        summary: 'Bağış kaydını sil (sadece admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idPathParam],
        responses: {
          204: { description: 'Başarıyla silindi' },
          400: errorResponses.BadRequest,
          401: errorResponses.Unauthorized,
          403: errorResponses.Forbidden,
          404: errorResponses.NotFound,
        },
      },
    },
    '/api/istatistikler': {
      get: {
        tags: ['İstatistikler'],
        summary: 'Panel özet sayıları ve dağılımları',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Özet istatistikler, kan grubu/durum/şehir dağılımı ve son 5 bağış' },
          401: errorResponses.Unauthorized,
        },
      },
    },
  },
};

const options = {
  definition: swaggerDefinition,
  apis: [path.resolve(__dirname, '../routes/*.js')],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;