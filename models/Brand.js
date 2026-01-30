// models/Brand.js
const mongoose = require('mongoose');

const BrandSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Brand adı zorunludur'],
    trim: true,
    minlength: [2, 'Brand adı en az 2 karakter olmalıdır'],
    maxlength: [50, 'Brand adı en fazla 50 karakter olabilir'],
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Brand açıklaması zorunludur'],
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
    unique: true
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
BrandSchema.pre('save', function(next) {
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

// Static method - aktif markaları getir
BrandSchema.statics.getActiveBrands = function() {
  return this.find({ status: 'active' }).sort({ name: 1 });
};

// Instance method - marka durumunu toggle et
BrandSchema.methods.toggleStatus = function() {
  this.status = this.status === 'active' ? 'inactive' : 'active';
  return this.save();
};

// Instance method - ürün sayısını güncelle
BrandSchema.methods.updateProductCount = function(count) {
  this.productCount = count;
  return this.save();
};

// Sadece gerekli index’ler
BrandSchema.index({ status: 1 });
BrandSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Brand', BrandSchema);
