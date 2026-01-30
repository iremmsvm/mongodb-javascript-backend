// routes/brands.js
const express = require('express');
const router = express.Router();
const Brand = require('../models/brand'); // Brand modelini oluşturmuş olmalısın
const { app } = require('../server');
const brand = require('../models/brand');

// ✅ Tüm markalar
router.get('/list', async (req, res, next) => {
  try {
    const brands = await Brand.find();
    console.log(brands);
    res.json(brands);
  } catch (err) {
    next(err);
  }
});
router.get('/', async (req, res, next) => {
  try {
    const brands = await Brand.find();
    res.json(brands);
  } catch (err) {
    next(err);
  }
});

// ✅ İstatistikler (sabit path)
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Brand.countDocuments();
    const active = await Brand.countDocuments({ status: 'active' });
    res.json({ total, active, inactive: total - active });
  } catch (err) {
    next(err);
  }
});

// ✅ Sadece aktif markalar (sabit path)
router.get('/active-only', async (req, res, next) => {
  try {
    const brands = await Brand.find({ status: 'active' });
    res.json(brands);
  } catch (err) {
    next(err);
  }
});

// ✅ Toplu silme (sabit path)
router.post('/bulk-delete', async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'Geçersiz ID listesi' });
    }
    const result = await Brand.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) {
    next(err);
  }
});

// ✅ Yeni marka ekleme
router.post('/', async (req, res, next) => {
  try {
    const brand = new Brand(req.body);
    const savedBrand = await brand.save();
    
    res.status(201).json({
      success: true,
      message: 'Ürün başarıyla oluşturuldu',
      data: savedBrand
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Marka oluşturulurken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Ürün güncelle - Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedBrand = await brand.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!updatedBrand) {
      return res.status(404).json({ 
        success: false, 
        message: 'Marka bulunamadı' 
      });
    }
    
    res.json({
      success: true,
      message: 'Marka başarıyla güncellendi',
      data: updatedBrand
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Marka güncellenirken hata oluştu',
      error: err.message
    });
  }
});


// ✅ Tek marka getir (dinamik path)
router.get('/:id', async (req, res, next) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) return res.status(404).json({ message: 'Brand bulunamadı' });
    res.json(brand);
  } catch (err) {
    next(err);
  }
});

// PUT /list/:id → Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedBrand = await Brand.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedBrand) return res.status(404).json({ message: 'Brand bulunamadı' });
    res.json(updatedBrand);
  } catch (err) {
    next(err);
  }
});

// ✅ Durum toggle (aktif/pasif)
router.patch('/:id/toggle-status', async (req, res, next) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) return res.status(404).json({ message: 'Brand bulunamadı' });

    brand.status = brand.status === 'active' ? 'inactive' : 'active';
    await brand.save();

    res.json({ success: true, newStatus: brand.status });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/brands/list/:id → Angular frontend ile uyumlu
router.delete('/list/:id', async (req, res, next) => {
  try {
    const deleted = await Brand.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Brand bulunamadı' });
    res.json({ success: true, deleted });
  } catch (err) {
    next(err);
  }
});

// Root endpoint
app.get('/brands/:id', (req, res) => {
  res.json({
    message: 'Brand Management API',
    version: '1.0.0',
    endpoints: {
      brands: '/api/brands/:id',
      health: '/health'
    }
  });
});

module.exports = router;
