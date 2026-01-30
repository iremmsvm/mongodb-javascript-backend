const express = require('express');
const router = express.Router();
const Panel = require('../models/Panel');
const auth = require('../middleware/auth'); // Auth middleware'inizi import edin

// Panel verilerini getir
router.get('/data', auth, async (req, res) => {
  try {
    const panels = await Panel.findByUserId(req.user.id);
    
    if (panels.length > 0) {
      res.json(panels[0]); // Son panel verisini döndür
    } else {
      res.json(null); // Veri yoksa null döndür
    }
  } catch (error) {
    console.error('Panel data getirme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Panel verileri getirilemedi',
      error: error.message 
    });
  }
});

// Panel verilerini kaydet
router.post('/data', auth, async (req, res) => {
  try {
    const {
      selectedCategory,
      selectedCustomer,
      selectedBrand,
      selectedProduct,
      selectedProject,
      username,
      panelStates,
      processes
    } = req.body;

    // Kullanıcının mevcut panelini bul
    let panel = await Panel.findOne({ 
      userId: req.user.id, 
      isActive: true 
    });

    if (panel) {
      // Mevcut paneli güncelle
      panel.selectedCategory = selectedCategory || panel.selectedCategory;
      panel.selectedCustomer = selectedCustomer || panel.selectedCustomer;
      panel.selectedBrand = selectedBrand || panel.selectedBrand;
      panel.selectedProduct = selectedProduct || panel.selectedProduct;
      panel.selectedProject = selectedProject || panel.selectedProject;
      panel.username = username || panel.username;
      panel.panelStates = panelStates || panel.panelStates;
      
      if (processes) {
        panel.processes = processes;
      }
      
      panel.updatedBy = req.user.username || req.user.email;
      panel.lastActivity = new Date();
      
      await panel.save();
    } else {
      // Yeni panel oluştur
      panel = new Panel({
        selectedCategory,
        selectedCustomer,
        selectedBrand,
        selectedProduct,
        selectedProject,
        username: username || req.user.username || req.user.email,
        userId: req.user.id,
        panelStates: panelStates || {},
        processes: processes || {},
        createdBy: req.user.username || req.user.email,
        updatedBy: req.user.username || req.user.email
      });
      
      await panel.save();
    }

    // Populate edilerek döndür
    const populatedPanel = await Panel.findById(panel._id)
      .populate('selectedCategory', 'name')
      .populate('selectedCustomer', 'name')
      .populate('selectedBrand', 'name')
      .populate('selectedProduct', 'name')
      .populate('selectedProject', 'name');

    res.json({
      success: true,
      message: 'Panel verileri kaydedildi',
      data: populatedPanel
    });

  } catch (error) {
    console.error('Panel data kaydetme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Panel verileri kaydedilemedi',
      error: error.message 
    });
  }
});

// Panel verilerini güncelle
router.put('/data/:id', auth, async (req, res) => {
  try {
    const panel = await Panel.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    });

    if (!panel) {
      return res.status(404).json({ 
        success: false, 
        message: 'Panel bulunamadı' 
      });
    }

    // Güncelleme verilerini al
    const updateData = { ...req.body };
    updateData.updatedBy = req.user.username || req.user.email;
    updateData.lastActivity = new Date();

    // Panel güncelle
    Object.assign(panel, updateData);
    await panel.save();

    const populatedPanel = await Panel.findById(panel._id)
      .populate('selectedCategory', 'name')
      .populate('selectedCustomer', 'name')
      .populate('selectedBrand', 'name')
      .populate('selectedProduct', 'name')
      .populate('selectedProject', 'name');

    res.json({
      success: true,
      message: 'Panel güncellendi',
      data: populatedPanel
    });

  } catch (error) {
    console.error('Panel güncelleme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Panel güncellenemedi',
      error: error.message 
    });
  }
});

// Süreç durumunu güncelle
router.post('/process/update', auth, async (req, res) => {
  try {
    const { processType, itemIndex, updateData } = req.body;
    
    const panel = await Panel.findOne({ 
      userId: req.user.id, 
      isActive: true 
    });

    if (!panel) {
      return res.status(404).json({ 
        success: false, 
        message: 'Panel bulunamadı' 
      });
    }

    const success = panel.updateProcessItem(processType, itemIndex, updateData);
    
    if (!success) {
      return res.status(400).json({ 
        success: false, 
        message: 'Süreç öğesi güncellenemedi' 
      });
    }

    await panel.save();

    res.json({
      success: true,
      message: 'Süreç durumu güncellendi',
      data: {
        processType,
        itemIndex,
        updatedItem: panel.processes[processType].items[itemIndex],
        totalProgress: panel.totalProgress
      }
    });

  } catch (error) {
    console.error('Süreç güncelleme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Süreç güncellenemedi',
      error: error.message 
    });
  }
});

// Panel istatistikleri
router.get('/statistics', auth, async (req, res) => {
  try {
    const panel = await Panel.findOne({ 
      userId: req.user.id, 
      isActive: true 
    });

    if (!panel) {
      return res.json({
        success: true,
        data: {
          totalProgress: 0,
          processSummary: {},
          activeProcesses: 0,
          completedProcesses: 0,
          daysSinceCreation: 0
        }
      });
    }

    const processSummary = panel.getProcessSummary();
    const activeProcesses = Object.values(processSummary)
      .filter(p => p.inProgress > 0 || p.pending > 0).length;
    const completedProcesses = Object.values(processSummary)
      .filter(p => p.completionRate === 100).length;

    res.json({
      success: true,
      data: {
        totalProgress: panel.totalProgress,
        processSummary,
        activeProcesses,
        completedProcesses,
        daysSinceCreation: panel.daysSinceCreation,
        lastActivity: panel.lastActivity
      }
    });

  } catch (error) {
    console.error('İstatistik hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'İstatistikler getirilemedi',
      error: error.message 
    });
  }
});

// Kullanıcı panel ayarları
router.get('/settings/:userId', auth, async (req, res) => {
  try {
    // Sadece kendi ayarlarına erişim
    if (req.params.userId !== req.user.id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Erişim yetkisi yok' 
      });
    }

    const panel = await Panel.findOne({ 
      userId: req.params.userId, 
      isActive: true 
    });

    res.json({
      success: true,
      data: {
        panelStates: panel?.panelStates || {},
        preferences: {
          autoSave: true,
          notifications: true,
          theme: 'light'
        }
      }
    });

  } catch (error) {
    console.error('Ayarlar getirme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ayarlar getirilemedi',
      error: error.message 
    });
  }
});

// Kullanıcı panel ayarlarını kaydet
router.post('/settings/:userId', auth, async (req, res) => {
  try {
    // Sadece kendi ayarlarını değiştirme
    if (req.params.userId !== req.user.id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Erişim yetkisi yok' 
      });
    }

    const { panelStates, preferences } = req.body;
    
    let panel = await Panel.findOne({ 
      userId: req.params.userId, 
      isActive: true 
    });

    if (panel) {
      if (panelStates) {
        panel.panelStates = { ...panel.panelStates, ...panelStates };
      }
      
      panel.updatedBy = req.user.username || req.user.email;
      panel.lastActivity = new Date();
      
      await panel.save();
    } else {
      // Eğer panel yoksa yeni oluştur
      panel = new Panel({
        userId: req.params.userId,
        panelStates: panelStates || {},
        processes: {},
        createdBy: req.user.username || req.user.email,
        updatedBy: req.user.username || req.user.email
      });
      
      await panel.save();
    }

    res.json({
      success: true,
      message: 'Ayarlar kaydedildi',
      data: {
        panelStates: panel.panelStates,
        preferences: preferences || { autoSave: true, notifications: true, theme: 'light' }
      }
    });

  } catch (error) {
    console.error('Ayarlar kaydetme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ayarlar kaydedilemedi',
      error: error.message 
    });
  }
});

// Panel silme (soft delete)
router.delete('/data/:id', auth, async (req, res) => {
  try {
    const panel = await Panel.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    });

    if (!panel) {
      return res.status(404).json({ 
        success: false, 
        message: 'Panel bulunamadı' 
      });
    }

    panel.isActive = false;
    panel.updatedBy = req.user.username || req.user.email;
    panel.lastActivity = new Date();
    
    await panel.save();

    res.json({
      success: true,
      message: 'Panel silindi'
    });

  } catch (error) {
    console.error('Panel silme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Panel silinemedi',
      error: error.message 
    });
  }
});

// Kullanıcının tüm panellerini listele
router.get('/list', auth, async (req, res) => {
  try {
    const panels = await Panel.find({ 
      userId: req.user.id, 
      isActive: true 
    })
    .populate('selectedCategory', 'name')
    .populate('selectedCustomer', 'name')
    .populate('selectedBrand', 'name')
    .populate('selectedProduct', 'name')
    .populate('selectedProject', 'name')
    .sort({ lastActivity: -1 });

    res.json({
      success: true,
      data: panels
    });

  } catch (error) {
    console.error('Panel listesi getirme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Panel listesi getirilemedi',
      error: error.message 
    });
  }
});

module.exports = router;