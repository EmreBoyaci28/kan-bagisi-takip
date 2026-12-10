const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getBagisNoktalari,
  getBagisNoktasiById,
  createBagisNoktasi,
  updateBagisNoktasi,
  deleteBagisNoktasi,
} = require('../controllers/bagisNoktasiController');
const { verifyToken, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Geçerli bir bağış noktası ID değeri girin.')
    .toInt(),
];

const listQueryValidation = [
  query('q')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Arama metni en fazla 150 karakter olabilir.'),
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
];

const bagisNoktasiBodyValidation = [
  body('ad')
    .notEmpty()
    .withMessage('Bağış noktası adı zorunludur.')
    .bail()
    .isString()
    .withMessage('Bağış noktası adı metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Bağış noktası adı 2 ile 100 karakter arasında olmalıdır.'),
  body('sehir')
    .notEmpty()
    .withMessage('Şehir alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Şehir metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Şehir 2 ile 50 karakter arasında olmalıdır.'),
  body('ilce')
    .notEmpty()
    .withMessage('İlçe alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('İlçe metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('İlçe 2 ile 50 karakter arasında olmalıdır.'),
  body('adres')
    .notEmpty()
    .withMessage('Adres alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Adres metin formatında olmalıdır.')
    .trim()
    .isLength({ min: 5, max: 255 })
    .withMessage('Adres 5 ile 255 karakter arasında olmalıdır.'),
  body('telefon')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Telefon metin formatında olmalıdır.')
    .trim()
    .isLength({ max: 20 })
    .withMessage('Telefon en fazla 20 karakter olabilir.'),
  body('calisma_saatleri')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Çalışma saatleri metin formatında olmalıdır.')
    .trim()
    .isLength({ max: 100 })
    .withMessage('Çalışma saatleri en fazla 100 karakter olabilir.'),
  body('aktif')
    .optional()
    .isBoolean()
    .withMessage('Aktif alanı true veya false olmalıdır.')
    .toBoolean(),
];

router.get('/', verifyToken, listQueryValidation, validate, getBagisNoktalari);
router.get('/:id', verifyToken, idParamValidation, validate, getBagisNoktasiById);
router.post(
  '/',
  verifyToken,
  requireRole('admin'),
  bagisNoktasiBodyValidation,
  validate,
  createBagisNoktasi
);
router.put(
  '/:id',
  verifyToken,
  requireRole('admin'),
  idParamValidation,
  bagisNoktasiBodyValidation,
  validate,
  updateBagisNoktasi
);
router.delete(
  '/:id',
  verifyToken,
  requireRole('admin'),
  idParamValidation,
  validate,
  deleteBagisNoktasi
);

module.exports = router;