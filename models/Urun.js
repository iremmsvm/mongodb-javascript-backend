// models/Urun.js
const mongoose = require('mongoose');

const UrunSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Ürün adı zorunludur'],
    trim: true,
    minlength: [2, 'Ürün adı en az 2 karakter olmalıdır'],
    maxlength: [100, 'Ürün adı en fazla 100 karakter olabilir'],
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Ürün açıklaması zorunludur'],
    trim: true,
    maxlength: [500, 'Açıklama en fazla 500 karakter olabilir']
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  price: {
    type: Number,
    required: [true, 'Fiyat zorunludur'],
    min: [0, 'Fiyat negatif olamaz']
  },
  stock: {
    type: Number,
    default: 0,
    min: [0, 'Stok negatif olamaz']
  },
  slug: {
    type: String,
    unique: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: null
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
UrunSchema.pre('save', function(next) {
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

// Static method - aktif ürünleri getir
UrunSchema.statics.getActiveUruns = function() {
  return this.find({ status: 'active' }).sort({ order: 1, name: 1 });
};

// Instance method - ürün durumunu toggle et
UrunSchema.methods.toggleStatus = function() {
  this.status = this.status === 'active' ? 'inactive' : 'active';
  return this.save();
};

// Instance method - stok güncelle
UrunSchema.methods.updateStock = function(quantity) {
  this.stock = quantity;
  return this.save();
};

// Index’ler
UrunSchema.index({ status: 1 });
UrunSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Urun', UrunSchema);
