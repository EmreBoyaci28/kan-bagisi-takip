function notFoundHandler(req, res) {
  return res.status(404).json({
    message: `İstenen kaynak bulunamadı: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Geçersiz JSON formatı gönderildi.',
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      message: 'Bu kayıt zaten mevcut. Benzersiz alanlar tekrar edemez.',
    });
  }

  if (err.code === '23503') {
    const isDelete = req.method === 'DELETE';
    return res.status(isDelete ? 409 : 400).json({
      message: isDelete
        ? 'Bu kayıt başka kayıtlarla ilişkili olduğu için silinemez.'
        : 'İlişkili kayıt bulunamadı. Geçersiz referans değeri gönderildi.',
    });
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      message: 'Geçersiz veri formatı gönderildi.',
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      message: 'Girilen değer veritabanı kısıtlamalarını karşılamıyor.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Sunucu hatası:', err.message);
  }

  return res.status(statusCode).json({
    message:
      statusCode >= 500
        ? 'Sunucuda beklenmeyen bir hata oluştu.'
        : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};