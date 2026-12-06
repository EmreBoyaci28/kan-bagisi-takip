const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Kimlik doğrulama gerekli. Lütfen giriş yapın.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      message: 'Kimlik doğrulama anahtarı bulunamadı.',
    });
  }

  if (!process.env.JWT_SECRET) {
    const err = new Error('JWT_SECRET ortam değişkeni tanımlı değil.');
    err.statusCode = 500;
    return next(err);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      ad_soyad: decoded.ad_soyad,
      email: decoded.email,
      role: decoded.role,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Oturum süresi doldu. Lütfen tekrar giriş yapın.',
      });
    }
    return res.status(401).json({
      message: 'Geçersiz oturum anahtarı.',
    });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Kimlik doğrulama gerekli.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Bu işlem için yetkiniz bulunmamaktadır.',
      });
    }

    return next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
};