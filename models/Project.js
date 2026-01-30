// models/Project.js
const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Proje adı zorunludur'],
    trim: true,
    minlength: [2, 'Proje adı en az 2 karakter olmalıdır'],
    maxlength: [50, 'Proje adı en fazla 50 karakter olabilir'],
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Proje açıklaması zorunludur'],
    trim: true,
    maxlength: [200, 'Açıklama en fazla 200 karakter olabilir']
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  taskCount: {
    type: Number,
    default: 0,
    min: [0, 'Görev sayısı negatif olamaz']
  },
  slug: {
    type: String,
    unique: true
  },
  parentProject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
  },
  order: {
    type: Number,
    default: 0
  },
  metadata: {
    seoTitle: String,
    seoDescription: String,
    image: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Slug oluşturma middleware
ProjectSchema.pre('save', function(next) {
  if (this.isModified('name') || this.isNew) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
  next();
});

// Virtual field - alt projeler
ProjectSchema.virtual('subprojects', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'parentProject'
});

// Static method - aktif projeleri getir
ProjectSchema.statics.getActiveProjects = function() {
  return this.find({ status: 'active' }).sort({ order: 1, name: 1 });
};

// Instance method - proje durumunu toggle et
ProjectSchema.methods.toggleStatus = function() {
  this.status = this.status === 'active' ? 'inactive' : 'active';
  return this.save();
};

// Instance method - görev sayısını güncelle
ProjectSchema.methods.updateTaskCount = function(count) {
  this.taskCount = count;
  return this.save();
};

// Sadece gerekli index’ler
ProjectSchema.index({ status: 1 });
ProjectSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Project', ProjectSchema);
