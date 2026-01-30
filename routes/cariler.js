const express = require('express');
const router = express.Router();
const Cari = require('../models/Cari');
const { body, validationResult, param, query } = require('express-validator');

// Validation middleware
const validateCari = [
  body('code')
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Cari kodu 1-20 karakter arasında olmalıdır')
    .matches(/^[A-Za-z0-9\-_]+$/)
    .withMessage('Cari kodu sadece harf, rakam, tire ve alt çizgi içerebilir'),
  
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Cari adı 1-100 karakter arasında olmalıdır'),
  
  body('type')
    .isIn(['customer', 'supplier', 'both'])
    .withMessage('Cari tipi customer, supplier veya both olmalıdır'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive'])
    .withMessage('Durum active veya inactive olmalıdır'),
  
  body('phone')
    .optional()
    .matches(/^[\+]?[0-9\s\-\(\)]*$/)
    .withMessage('Geçerli bir telefon numarası girin'),
  
  body('email')
    .optional()
    .isEmail()
    .withMessage('Geçerli bir e-posta adresi girin'),
  
  body('taxNumber')
    .optional()
    .matches(/^[0-9]*$/)
    .withMessage('Vergi numarası sadece rakam içermelidir')
];

const validateId = [
  param('id')
    .isMongoId()
    .withMessage('Geçersiz ID formatı')
];

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// @route   GET /api/caris
// @desc    Get all caris
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type, search } = req.query;
    
    let filter = { isDeleted: false };
    
    if (status) filter.status = status;
    if (type) filter.type = type;
    
    let query = Cari.find(filter);
    
    // Search functionality
    if (search) {
      query = query.or([
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ]);
    }
    
    // Pagination
    const skip = (page - 1) * limit;
    const caris = await query
      .sort({ createdAt: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit));
    
    const total = await Cari.countDocuments(filter);
    
    res.json({
      success: true,
      data: caris,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total,
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get caris error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});
// ✅ Root endpoint (Angular getCategories için)
router.get('/', async (req, res, next) => {
  try {
    const cariler = await Cari.find();
    res.json(cariler);
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/caris/search
// @desc    Search caris
// @access  Public
router.get('/search', [
  query('q').trim().isLength({ min: 1 }).withMessage('Arama terimi gereklidir')
], handleValidationErrors, async (req, res) => {
  try {
    const { q } = req.query;
    const caris = await Cari.searchByName(q);
    
    res.json({
      success: true,
      data: caris
    });
  } catch (error) {
    console.error('Search caris error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/caris/type/:type
// @desc    Get caris by type
// @access  Public
router.get('/type/:type', [
  param('type').isIn(['customer', 'supplier', 'both']).withMessage('Geçersiz cari tipi')
], handleValidationErrors, async (req, res) => {
  try {
    const { type } = req.params;
    const caris = await Cari.findByType(type);
    
    res.json({
      success: true,
      data: caris
    });
  } catch (error) {
    console.error('Get caris by type error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/caris/:id
// @desc    Get single cari
// @access  Public
router.get('/:id', validateId, handleValidationErrors, async (req, res) => {
  try {
    const cari = await Cari.findOne({ _id: req.params.id, isDeleted: false });
    
    if (!cari) {
      return res.status(404).json({
        success: false,
        message: 'Cari bulunamadı'
      });
    }
    
    res.json({
      success: true,
      data: cari
    });
  } catch (error) {
    console.error('Get cari error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/caris
// @desc    Create cari
// @access  Public
router.post('/', validateCari, handleValidationErrors, async (req, res) => {
  try {
    const { code, name, type, status, phone, email, address, taxOffice, taxNumber, creditLimit, paymentTerm, notes } = req.body;
    
    // Check if cari code already exists
    const existingCari = await Cari.findByCode(code);
    if (existingCari) {
      return res.status(400).json({
        success: false,
        message: 'Bu cari kodu zaten kullanılıyor'
      });
    }
    
    const cari = new Cari({
      code,
      name,
      type,
      status: status || 'active',
      phone,
      email,
      address,
      taxOffice,
      taxNumber,
      creditLimit: creditLimit || 0,
      paymentTerm: paymentTerm || 0,
      notes
    });
    
    const savedCari = await cari.save();
    
    res.status(201).json({
      success: true,
      message: 'Cari başarıyla oluşturuldu',
      data: savedCari
    });
  } catch (error) {
    console.error('Create cari error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Bu cari kodu zaten kullanılıyor'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/caris/:id
// @desc    Update cari
// @access  Public
router.put('/:id', [...validateId, ...validateCari], handleValidationErrors, async (req, res) => {
  try {
    const { code, name, type, status, phone, email, address, taxOffice, taxNumber, creditLimit, paymentTerm, notes } = req.body;
    
    const cari = await Cari.findOne({ _id: req.params.id, isDeleted: false });
    if (!cari) {
      return res.status(404).json({
        success: false,
        message: 'Cari bulunamadı'
      });
    }
    
    // Check if new code conflicts with existing cari (excluding current)
    if (code !== cari.code) {
      const existingCari = await Cari.findByCode(code);
      if (existingCari && existingCari._id.toString() !== req.params.id) {
        return res.status(400).json({
          success: false,
          message: 'Bu cari kodu zaten kullanılıyor'
        });
      }
    }
    
    // Update fields
    cari.code = code;
    cari.name = name;
    cari.type = type;
    cari.status = status || cari.status;
    cari.phone = phone;
    cari.email = email;
    cari.address = address;
    cari.taxOffice = taxOffice;
    cari.taxNumber = taxNumber;
    cari.creditLimit = creditLimit || cari.creditLimit;
    cari.paymentTerm = paymentTerm || cari.paymentTerm;
    cari.notes = notes;
    
    const updatedCari = await cari.save();
    
    res.json({
      success: true,
      message: 'Cari başarıyla güncellendi',
      data: updatedCari
    });
  } catch (error) {
    console.error('Update cari error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PATCH /api/caris/:id/toggle-status
// @desc    Toggle cari status
// @access  Public
router.patch('/:id/toggle-status', validateId, handleValidationErrors, async (req, res) => {
  try {
    const cari = await Cari.findOne({ _id: req.params.id, isDeleted: false });
    if (!cari) {
      return res.status(404).json({
        success: false,
        message: 'Cari bulunamadı'
      });
    }
    
    cari.status = cari.status === 'active' ? 'inactive' : 'active';
    const updatedCari = await cari.save();
    
    res.json({
      success: true,
      message: `Cari durumu ${updatedCari.status === 'active' ? 'aktif' : 'pasif'} olarak güncellendi`,
      data: updatedCari
    });
  } catch (error) {
    console.error('Toggle cari status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/caris/:id
// @desc    Delete cari (soft delete)
// @access  Public
router.delete('/:id', validateId, handleValidationErrors, async (req, res) => {
  try {
    const cari = await Cari.findOne({ _id: req.params.id, isDeleted: false });
    if (!cari) {
      return res.status(404).json({
        success: false,
        message: 'Cari bulunamadı'
      });
    }
    
    // Soft delete
    cari.isDeleted = true;
    await cari.save();
    
    res.json({
      success: true,
      message: 'Cari başarıyla silindi'
    });
  } catch (error) {
    console.error('Delete cari error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/caris/stats/summary
// @desc    Get caris summary statistics
// @access  Public
router.get('/stats/summary', async (req, res) => {
  try {
    const [
      totalCaris,
      activeCaris,
      inactiveCaris,
      customers,
      suppliers,
      both
    ] = await Promise.all([
      Cari.countDocuments({ isDeleted: false }),
      Cari.countDocuments({ status: 'active', isDeleted: false }),
      Cari.countDocuments({ status: 'inactive', isDeleted: false }),
      Cari.countDocuments({ type: 'customer', isDeleted: false }),
      Cari.countDocuments({ type: 'supplier', isDeleted: false }),
      Cari.countDocuments({ type: 'both', isDeleted: false })
    ]);
    
    res.json({
      success: true,
      data: {
        total: totalCaris,
        active: activeCaris,
        inactive: inactiveCaris,
        customers: customers + both,
        suppliers: suppliers + both,
        customerOnly: customers,
        supplierOnly: suppliers,
        both: both
      }
    });
  } catch (error) {
    console.error('Get caris stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;