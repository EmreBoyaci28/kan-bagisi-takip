const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getBagiscilar,
  getBagisciById,
  createBagisci,
  updateBagisci,
  deleteBagisci,
} = require('../controllers/bagisciController');
const { verifyToken, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağışçı ID değeri girin.')
    .toInt(),
];

const listQueryValidation = [
  query('q')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Arama metni en fazla 150 karakter olabilir.'),
  query('kan_grubu_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir kan grubu ID değeri girin.')
    .toInt(),
  query('sehir')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Şehir filtresi en fazla 50 karakter olabilir.'),
  query('aktif')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('Aktif filtresi true veya false olmalıdır.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Sayfa numarası en az 1 olmalıdır.')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Sayfa başına kayıt sayısı 1 ile 100 arasında olmalıdır.')
    .toInt(),
  query('sort')
    .optional()
    .isIn([
      'yeni',
      'eski',
      'ad_asc',
      'ad_desc',
      'sehir_asc',
      'sehir_desc',
      'kan_grubu_asc',
    ])
    .withMessage('Geçersiz sıralama parametresi.'),
];

const bagisciBodyValidation = [
  body('ad_soyad')
    .notEmpty()
    .withMessage('Ad soyad alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Ad soyad metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Ad soyad 2 ile 100 karakter arasında olmalıdır.'),
  body('email')
    .notEmpty()
    .withMessage('E-posta alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('E-posta metin formatında olmalıdır.')
    .trim()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin.')
    .bail()
    .isLength({ max: 150 })
    .withMessage('E-posta adresi en fazla 150 karakter olabilir.')
    .toLowerCase(),
  body('telefon')
    .notEmpty()
    .withMessage('Telefon alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Telefon metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage('Telefon 7 ile 20 karakter arasında olmalıdır.'),
  body('dogum_tarihi')
    .notEmpty()
    .withMessage('Doğum tarihi zorunludur.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(
      'Doğum tarihi YYYY-AA-GG formatında geçerli bir tarih olmalıdır.'
    )
    .bail()
    .custom((value) => {
      if (new Date(value) > new Date()) {
        throw new Error('Doğum tarihi gelecekte olamaz.');
      }
      return true;
    }),
  body('sehir')
    .notEmpty()
    .withMessage('Şehir alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Şehir metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Şehir 2 ile 50 karakter arasında olmalıdır.'),
  body('kan_grubu_id')
    .notEmpty()
    .withMessage('Kan grubu seçimi zorunludur.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir kan grubu ID değeri girin.')
    .toInt(),
  body('aktif')
    .optional()
    .isBoolean()
    .withMessage('Aktif alanı true veya false olmalıdır.')
    .toBoolean(),
  body('notlar')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Notlar metin formatında olmalıdır.')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notlar en fazla 500 karakter olabilir.'),
];

router.get('/', verifyToken, listQueryValidation, validate, getBagiscilar);
router.get('/:id', verifyToken, idParamValidation, validate, getBagisciById);
router.post('/', verifyToken, bagisciBodyValidation, validate, createBagisci);
router.put(
  '/:id',
  verifyToken,
  idParamValidation,
  bagisciBodyValidation,
  validate,
  updateBagisci
);
router.delete(
  '/:id',
  verifyToken,
  requireRole('admin'),
  idParamValidation,
  validate,
  deleteBagisci
);

module.exports = router;