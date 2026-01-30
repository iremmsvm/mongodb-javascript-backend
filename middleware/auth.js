const jwt = require('jsonwebtoken');

// JWT token doğrulama middleware'i
const auth = (req, res, next) => {
  try {
    // Token'ı header'dan al
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Erişim reddedildi. Token bulunamadı.'
      });
    }

    // Token'ı doğrula
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Kullanıcı bilgilerini request'e ekle
    req.user = decoded;
    
    next();
  } catch (error) {
    console.error('Auth middleware hatası:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Geçersiz token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token süresi doldu'
      });
    }
    
    res.status(401).json({
      success: false,
      message: 'Token doğrulanamadı'
    });
  }
};

// Test için basit auth middleware (geliştirme aşaması)
const authTest = (req, res, next) => {
  // Test kullanıcısı oluştur
  req.user = {
    id: '507f1f77bcf86cd799439011', // Test MongoDB ObjectId
    username: 'testuser',
    email: 'test@example.com'
  };
  next();
};

module.exports = process.env.NODE_ENV === 'development' ? authTest : auth;