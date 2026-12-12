const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getBagisKayitlari,
  getBagisKaydiById,
  createBagisKaydi,
  updateBagisKaydi,
  deleteBagisKaydi,
} = require('../controllers/bagisKaydiController');
const { verifyToken, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const DURUMLAR = ['planlandi', 'tamamlandi', 'iptal'];

const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağış kaydı ID değeri girin.')
    .toInt(),
];

const listQueryValidation = [
  query('q')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Arama metni en fazla 150 karakter olabilir.'),
  query('bagisci_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağışçı ID değeri girin.')
    .toInt(),
  query('bagis_noktasi_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağış noktası ID değeri girin.')
    .toInt(),
  query('durum')
    .optional()
    .isIn(DURUMLAR)
    .withMessage('Durum planlandi, tamamlandi veya iptal olmalıdır.'),
  query('baslangic_tarihi')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Başlangıç tarihi YYYY-AA-GG formatında olmalıdır.'),
  query('bitis_tarihi')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Bitiş tarihi YYYY-AA-GG formatında olmalıdır.'),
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
];

const createBodyValidation = [
  body('bagisci_id')
    .notEmpty()
    .withMessage('Bağışçı seçimi zorunludur.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağışçı ID değeri girin.')
    .toInt(),
  body('bagis_noktasi_id')
    .notEmpty()
    .withMessage('Bağış noktası seçimi zorunludur.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağış noktası ID değeri girin.')
    .toInt(),
  body('bagis_tarihi')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Bağış tarihi YYYY-AA-GG formatında olmalıdır.'),
  body('miktar_ml')
    .optional()
    .isInt({ min: 200, max: 600 })
    .withMessage('Bağış miktarı 200 ile 600 ml arasında olmalıdır.')
    .toInt(),
  body('durum')
    .optional()
    .isIn(DURUMLAR)
    .withMessage('Durum planlandi, tamamlandi veya iptal olmalıdır.'),
  body('aciklama')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Açıklama metin formatında olmalıdır.')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Açıklama en fazla 500 karakter olabilir.'),
];

const patchBodyValidation = [
  body('bagisci_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağışçı ID değeri girin.')
    .toInt(),
  body('bagis_noktasi_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağış noktası ID değeri girin.')
    .toInt(),
  body('bagis_tarihi')
    .optional()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Bağış tarihi YYYY-AA-GG formatında olmalıdır.'),
  body('miktar_ml')
    .optional()
    .isInt({ min: 200, max: 600 })
    .withMessage('Bağış miktarı 200 ile 600 ml arasında olmalıdır.')
    .toInt(),
  body('durum')
    .optional()
    .isIn(DURUMLAR)
    .withMessage('Durum planlandi, tamamlandi veya iptal olmalıdır.'),
  body('aciklama')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Açıklama metin formatında olmalıdır.')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Açıklama en fazla 500 karakter olabilir.'),
];

router.get('/', verifyToken, listQueryValidation, validate, getBagisKayitlari);
router.get('/:id', verifyToken, idParamValidation, validate, getBagisKaydiById);
router.post(
  '/',
  verifyToken,
  requireRole('admin'),
  createBodyValidation,
  validate,
  createBagisKaydi
);
router.patch(
  '/:id',
  verifyToken,
  requireRole('admin'),
  idParamValidation,
  patchBodyValidation,
  validate,
  updateBagisKaydi
);
router.delete(
  '/:id',
  verifyToken,
  requireRole('admin'),
  idParamValidation,
  validate,
  deleteBagisKaydi
);

module.exports = router;