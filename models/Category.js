// models/Category.js
const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Kategori adı zorunludur'],
    trim: true,
    minlength: [2, 'Kategori adı en az 2 karakter olmalıdır'],
    maxlength: [50, 'Kategori adı en fazla 50 karakter olabilir'],
    unique: true // ❌ index burada zaten tanımlı
  },
  description: {
    type: String,
    required: [true, 'Kategori açıklaması zorunludur'],
    trim: true,
    maxlength: [200, 'Açıklama en fazla 200 karakter olabilir']
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  productCount: {
    type: Number,
    default: 0,
    min: [0, 'Ürün sayısı negatif olamaz']
  },
  slug: {
    type: String,
    unique: true // ❌ index burada zaten tanımlı
  },
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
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
CategorySchema.pre('save', function(next) {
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

// Virtual field - alt kategoriler
CategorySchema.virtual('subcategories', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parentCategory'
});

// Static method - aktif kategorileri getir
CategorySchema.statics.getActiveCategories = function() {
  return this.find({ status: 'active' }).sort({ order: 1, name: 1 });
};

// Instance method - kategori durumunu toggle et
CategorySchema.methods.toggleStatus = function() {
  this.status = this.status === 'active' ? 'inactive' : 'active';
  return this.save();
};

// Instance method - ürün sayısını güncelle
CategorySchema.methods.updateProductCount = function(count) {
  this.productCount = count;
  return this.save();
};

// Sadece gerekli index’ler
CategorySchema.index({ status: 1 });
CategorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Category', CategorySchema);
