// routes/categories.js
const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { app } = require('../server');

// ✅ Tüm kategoriler
router.get('/list', async (req, res, next) => {

  try {
    const categories = await Category.find();


    console.log(categories);
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// ✅ Root endpoint (Angular getCategories için)
router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find();
    res.json(categories);
  } catch (err) {
    next(err);
  }
});


// ✅ İstatistikler (sabit path)
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Category.countDocuments();
    const active = await Category.countDocuments({ isActive: true });
    res.json({ total, active, inactive: total - active });
  } catch (err) {
    next(err);
  }
});

// ✅ Sadece aktif kategoriler (sabit path)
router.get('/active-only', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true });
    res.json(categories);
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
    const result = await Category.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) {
    next(err);
  }
});

// ✅ Yeni kategori ekleme
router.post('/', async (req, res, next) => {
  try {
    const category = new Category(req.body);
    const savedCategory = await category.save();
    
    res.status(201).json({
      success: true,
      message: 'Kategori başarıyla oluşturuldu',
      data: savedCategory
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Kategori oluşturulurken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Ürün güncelle - Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!updatedCategory) {
      return res.status(404).json({ 
        success: false, 
        message: 'Kategori bulunamadı' 
      });
    }
    
    res.json({
      success: true,
      message: 'Ürün başarıyla güncellendi',
      data: updatedCategory
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Category güncellenirken hata oluştu',
      error: err.message
    });
  }
});


// ✅ Tek kategori getir (dinamik path)
router.get('/:id', async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Kategori bulunamadı' });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

// PUT /list/:id → Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedCategory) return res.status(404).json({ message: 'Kategori bulunamadı' });
    res.json(updatedCategory);
  } catch (err) {
    next(err);
  }
});
// ✅ Durum toggle (aktif/pasif)
router.patch('/:id/toggle-status', async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Kategori bulunamadı' });

    category.isActive = !category.isActive;
    await category.save();

    res.json({ success: true, newStatus: category.isActive });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/categories/list/:id → Angular frontend ile uyumlu
router.delete('/list/:id', async (req, res, next) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Kategori bulunamadı' });
    res.json({ success: true, deleted });
  } catch (err) {
    next(err);
  }
});


// ✅ Ürün sayısını güncelle
router.patch('/:id/product-count', async (req, res, next) => {
  try {
    const { count } = req.body;
    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      { productCount: count },
      { new: true }
    );
    if (!updatedCategory) return res.status(404).json({ message: 'Kategori bulunamadı' });
    res.json(updatedCategory);
  } catch (err) {
    next(err);
  }
});

module.exports = router;// Root endpoint
app.get('/:id', (req, res) => {
    res.json({
        message: 'Category Management API',
        version: '1.0.0',
        endpoints: {
            categories: '/api/categories/:id',
            health: '/health'
        }
    });
});

