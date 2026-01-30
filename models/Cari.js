const mongoose = require('mongoose');

const cariSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Cari kodu gereklidir'],
    unique: true,
    trim: true,
    uppercase: true,
    maxlength: [20, 'Cari kodu en fazla 20 karakter olabilir']
  },
  name: {
    type: String,
    required: [true, 'Cari adı gereklidir'],
    trim: true,
    maxlength: [100, 'Cari adı en fazla 100 karakter olabilir']
  },
  type: {
    type: String,
    required: [true, 'Cari tipi gereklidir'],
    enum: {
      values: ['customer', 'supplier', 'both'],
      message: 'Cari tipi customer, supplier veya both olmalıdır'
    },
    default: 'customer'
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'inactive'],
      message: 'Durum active veya inactive olmalıdır'
    },
    default: 'active'
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Telefon numarası en fazla 20 karakter olabilir'],
    validate: {
      validator: function(v) {
        return !v || /^[\+]?[0-9\s\-\(\)]+$/.test(v);
      },
      message: 'Geçerli bir telefon numarası girin'
    }
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [100, 'E-posta adresi en fazla 100 karakter olabilir'],
    validate: {
      validator: function(v) {
        return !v || /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(v);
      },
      message: 'Geçerli bir e-posta adresi girin'
    }
  },
  address: {
    type: String,
    trim: true,
    maxlength: [500, 'Adres en fazla 500 karakter olabilir']
  },
  taxOffice: {
    type: String,
    trim: true,
    maxlength: [100, 'Vergi dairesi adı en fazla 100 karakter olabilir']
  },
  taxNumber: {
    type: String,
    trim: true,
    maxlength: [20, 'Vergi numarası en fazla 20 karakter olabilir'],
    validate: {
      validator: function(v) {
        return !v || /^[0-9]+$/.test(v);
      },
      message: 'Vergi numarası sadece rakam içermelidir'
    }
  },
  balance: {
    type: Number,
    default: 0,
    get: v => Math.round(v * 100) / 100 // 2 decimal places
  },
  creditLimit: {
    type: Number,
    default: 0,
    min: [0, 'Kredi limiti negatif olamaz'],
    get: v => Math.round(v * 100) / 100
  },
  paymentTerm: {
    type: Number,
    default: 0,
    min: [0, 'Ödeme vadesi negatif olamaz']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notlar en fazla 1000 karakter olabilir']
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { getters: true },
  toObject: { getters: true }
});

// Indexes
cariSchema.index({ code: 1 });
cariSchema.index({ name: 1 });
cariSchema.index({ type: 1 });
cariSchema.index({ status: 1 });
cariSchema.index({ isDeleted: 1 });

// Compound indexes
cariSchema.index({ type: 1, status: 1 });
cariSchema.index({ name: 'text', code: 'text' }); // Text search

// Pre-save middleware
cariSchema.pre('save', function(next) {
  if (this.isModified('code')) {
    this.code = this.code.toUpperCase();
  }
  next();
});

// Instance methods
cariSchema.methods.updateBalance = function(amount) {
  this.balance += amount;
  return this.save();
};

cariSchema.methods.isCustomer = function() {
  return this.type === 'customer' || this.type === 'both';
};

cariSchema.methods.isSupplier = function() {
  return this.type === 'supplier' || this.type === 'both';
};

// Static methods
cariSchema.statics.findByCode = function(code) {
  return this.findOne({ code: code.toUpperCase(), isDeleted: false });
};

cariSchema.statics.findActive = function() {
  return this.find({ status: 'active', isDeleted: false });
};

cariSchema.statics.findByType = function(type) {
  return this.find({ type, isDeleted: false });
};

cariSchema.statics.searchByName = function(searchTerm) {
  return this.find({
    $and: [
      { isDeleted: false },
      {
        $or: [
          { name: { $regex: searchTerm, $options: 'i' } },
          { code: { $regex: searchTerm, $options: 'i' } }
        ]
      }
    ]
  });
};

// Virtual for full display name
cariSchema.virtual('displayName').get(function() {
  return `${this.code} - ${this.name}`;
});

module.exports = mongoose.model('Cari', cariSchema);