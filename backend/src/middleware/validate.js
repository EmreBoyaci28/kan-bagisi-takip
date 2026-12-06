const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Doğrulama hatası. Lütfen girdiğiniz bilgileri kontrol edin.',
      errors: errors.array().map((err) => ({
        field: err.path || err.type,
        message: err.msg,
      })),
    });
  }

  return next();
}

module.exports = validate;