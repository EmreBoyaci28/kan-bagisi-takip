const express = require('express');
const { body } = require('express-validator');
const { register, login, me } = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const registerValidation = [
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
  body('password')
    .notEmpty()
    .withMessage('Şifre alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Şifre metin formatında olmalıdır.')
    .bail()
    .isLength({ min: 6, max: 100 })
    .withMessage('Şifre en az 6 karakter olmalıdır.'),
];

const loginValidation = [
  body('email')
    .notEmpty()
    .withMessage('E-posta alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('E-posta metin formatında olmalıdır.')
    .trim()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin.')
    .toLowerCase(),
  body('password')
    .notEmpty()
    .withMessage('Şifre alanı zorunludur.')
    .bail()
    .isString()
    .withMessage('Şifre metin formatında olmalıdır.'),
];

router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);
router.get('/me', verifyToken, me);

module.exports = router;