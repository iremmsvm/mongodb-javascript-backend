// routes/urunler.js
const express = require('express');
const router = express.Router();
const Urun = require('../models/Urun');

// ✅ Tüm ürünler - Angular service ile uyumlu format
router.get('/list', async (req, res, next) => {
  try {
    const urunler = await Urun.find().populate('category', 'name');
    
    // Angular service'in beklediği format
    res.json({
      success: true,
      message: 'Ürünler başarıyla listelendi',
      data: urunler
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Ürünler getirilirken hata oluştu',
      error: err.message
    });
  }
});
// ✅ Root endpoint (Angular getCategories için)
router.get('/', async (req, res, next) => {
  try {
    const urunler = await Urun.find();
    res.json(urunler);
  } catch (err) {
    next(err);
  }
});

// ✅ İstatistikler - Düzeltilmiş format
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Urun.countDocuments();
    const active = await Urun.countDocuments({ status: 'active' });
    const inactive = total - active;
    
    // Ortalama fiyat ve toplam stok hesapla
    const avgPriceResult = await Urun.aggregate([
      { $match: { price: { $exists: true, $ne: null } } },
      { $group: { _id: null, avgPrice: { $avg: "$price" } } }
    ]);
    
    const totalStockResult = await Urun.aggregate([
      { $match: { stock: { $exists: true, $ne: null } } },
      { $group: { _id: null, totalStock: { $sum: "$stock" } } }
    ]);

    // Aylık trend verisi
    const monthlyTrends = await Urun.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": -1, "_id.month": -1 } },
      { $limit: 12 }
    ]);

    const statsData = {
      overview: {
        totalUruns: total,
        activeUruns: active,
        inactiveUruns: inactive,
        avgPrice: avgPriceResult[0]?.avgPrice || 0,
        totalStock: totalStockResult[0]?.totalStock || 0
      },
      monthlyTrends: monthlyTrends
    };

    res.json({
      success: true,
      message: 'İstatistikler başarıyla getirildi',
      data: statsData
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'İstatistikler getirilirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Tek ürün getir - Angular service ile uyumlu
router.get('/list/:id', async (req, res, next) => {
  try {
    const urun = await Urun.findById(req.params.id).populate('category', 'name');
    if (!urun) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ürün bulunamadı' 
      });
    }
    
    res.json({
      success: true,
      message: 'Ürün başarıyla getirildi',
      data: urun
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Ürün getirilirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Yeni ürün ekleme
router.post('/', async (req, res, next) => {
  try {
    const urun = new Urun(req.body);
    const savedUrun = await urun.save();
    
    res.status(201).json({
      success: true,
      message: 'Ürün başarıyla oluşturuldu',
      data: savedUrun
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Ürün oluşturulurken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Ürün güncelle - Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedUrun = await Urun.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!updatedUrun) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ürün bulunamadı' 
      });
    }
    
    res.json({
      success: true,
      message: 'Ürün başarıyla güncellendi',
      data: updatedUrun
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Ürün güncellenirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Durum toggle - Angular service ile uyumlu
router.patch('/list/:id/toggle-status', async (req, res, next) => {
  try {
    const urun = await Urun.findById(req.params.id);
    if (!urun) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ürün bulunamadı' 
      });
    }

    urun.status = urun.status === 'active' ? 'inactive' : 'active';
    await urun.save();

    res.json({ 
      success: true, 
      message: 'Ürün durumu başarıyla değiştirildi',
      data: urun
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Durum güncellenirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Ürün sil - Angular frontend ile uyumlu
router.delete('/list/:id', async (req, res, next) => {
  try {
    const deleted = await Urun.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ 
        success: false, 
        message: 'Ürün bulunamadı' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Ürün başarıyla silindi',
      data: deleted
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Ürün silinirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Sadece aktif ürünler
router.get('/active-only', async (req, res, next) => {
  try {
    const urunler = await Urun.find({ status: 'active' }).populate('category', 'name');
    res.json({
      success: true,
      message: 'Aktif ürünler başarıyla listelendi',
      data: urunler
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Aktif ürünler getirilirken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Toplu silme
router.post('/bulk-delete', async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Geçersiz ID listesi' 
      });
    }
    
    const result = await Urun.deleteMany({ _id: { $in: ids } });
    res.json({ 
      success: true, 
      message: `${result.deletedCount} ürün başarıyla silindi`,
      deletedCount: result.deletedCount 
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Toplu silme işleminde hata oluştu',
      error: err.message
    });
  }
});

module.exports = router;