// routes/projects.js
const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const { app } = require('../server');

// ✅ Tüm projeler
router.get('/list', async (req, res, next) => {
  try {
    const projects = await Project.find();
    console.log(projects);
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

// ✅ İstatistikler
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Project.countDocuments();
    const active = await Project.countDocuments({ status: 'active' });
    res.json({ total, active, inactive: total - active });
  } catch (err) {
    next(err);
  }
});
// ✅ Root endpoint (Angular getCategories için)
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find();
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

// ✅ Sadece aktif projeler
router.get('/active-only', async (req, res, next) => {
  try {
    const projects = await Project.find({ status: 'active' });
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

// ✅ Toplu silme
router.post('/bulk-delete', async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'Geçersiz ID listesi' });
    }
    const result = await Project.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) {
    next(err);
  }
});


// ✅ Yeni ürün ekleme
router.post('/', async (req, res, next) => {
  try {
    const project = new Project(req.body);
    const savedProject = await project.save();
    
    res.status(201).json({
      success: true,
      message: 'Proje başarıyla oluşturuldu',
      data: savedProject
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Proje oluşturulurken hata oluştu',
      error: err.message
    });
  }
});

// ✅ Tek proje getir
router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Proje bulunamadı' });
    res.json(project);
  } catch (err) {
    next(err);
  }
});


// ✅ Ürün güncelle - Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!updatedProject) {
      return res.status(404).json({ 
        success: false, 
        message: 'Proje bulunamadı' 
      });
    }
    
    res.json({
      success: true,
      message: 'Proje başarıyla güncellendi',
      data: updatedProject
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: 'Proje güncellenirken hata oluştu',
      error: err.message
    });
  }
});

// PUT /list/:id → Angular frontend ile uyumlu
router.put('/list/:id', async (req, res, next) => {
  try {
    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedProject) return res.status(404).json({ message: 'Proje bulunamadı' });
    res.json(updatedProject);
  } catch (err) {
    next(err);
  }
});

// ✅ Durum toggle (aktif/pasif)
router.patch('/:id/toggle-status', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Proje bulunamadı' });

    project.status = project.status === 'active' ? 'inactive' : 'active';
    await project.save();

    res.json({ success: true, newStatus: project.status });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/projects/list/:id → Angular frontend ile uyumlu
router.delete('/list/:id', async (req, res, next) => {
  try {
    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Proje bulunamadı' });
    res.json({ success: true, deleted });
  } catch (err) {
    next(err);
  }
});

// ✅ Görev sayısını güncelle
router.patch('/:id/task-count', async (req, res, next) => {
  try {
    const { count } = req.body;
    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      { taskCount: count },
      { new: true }
    );
    if (!updatedProject) return res.status(404).json({ message: 'Proje bulunamadı' });
    res.json(updatedProject);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

// Root endpoint
app.get('/:id', (req, res) => {
  res.json({
    message: 'Project Management API',
    version: '1.0.0',
    endpoints: {
      projects: '/api/projects/:id',
      health: '/health'
    }
  });
});
