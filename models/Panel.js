const mongoose = require('mongoose');

const ProcessItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed'],
    default: 'pending'
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  assignedTo: {
    type: String,
    default: ''
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  notes: {
    type: String,
    default: ''
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  }
});

const ProcessSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  color: {
    type: String,
    required: true
  },
  items: [ProcessItemSchema],
  isActive: {
    type: Boolean,
    default: true
  },
  completionRate: {
    type: Number,
    default: 0
  }
});

const PanelStateSchema = new mongoose.Schema({
  researchDevelopment: {
    type: Boolean,
    default: true
  },
  graphicDesign: {
    type: Boolean,
    default: true
  },
  salesMarketing: {
    type: Boolean,
    default: true
  },
  production: {
    type: Boolean,
    default: true
  }
});

const PanelSchema = new mongoose.Schema({
  // Seçim verileri
  selectedCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  selectedCustomer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    default: null
  },
  selectedBrand: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    default: null
  },
  selectedProduct: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    default: null
  },
  selectedProject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
  },
  
  // Kullanıcı bilgisi
  username: {
    type: String,
    required: true,
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Panel durumları
  panelStates: {
    type: PanelStateSchema,
    default: () => ({})
  },
  
  // Süreç verileri
  processes: {
    researchDevelopment: {
      type: ProcessSchema,
      default: () => ({
        title: 'Ar-Ge Süreçleri',
        icon: 'now-ui-icons education_atom',
        color: 'primary',
        items: [
          { name: 'Pazar Araştırması', status: 'completed', progress: 100 },
          { name: 'Kavram Geliştirme', status: 'in-progress', progress: 75 },
          { name: 'Prototip Üretimi', status: 'pending', progress: 25 },
          { name: 'Test ve Doğrulama', status: 'pending', progress: 0 }
        ]
      })
    },
    graphicDesign: {
      type: ProcessSchema,
      default: () => ({
        title: 'Grafik Tasarım',
        icon: 'now-ui-icons design_palette',
        color: 'info',
        items: [
          { name: 'Logo Tasarımı', status: 'completed', progress: 100 },
          { name: 'Ambalaj Tasarımı', status: 'in-progress', progress: 60 },
          { name: 'Web Tasarımı', status: 'in-progress', progress: 40 },
          { name: 'Katalog Tasarımı', status: 'pending', progress: 0 }
        ]
      })
    },
    salesMarketing: {
      type: ProcessSchema,
      default: () => ({
        title: 'Satış ve Pazarlama',
        icon: 'now-ui-icons business_chart-bar-32',
        color: 'success',
        items: [
          { name: 'Pazar Stratejisi', status: 'completed', progress: 100 },
          { name: 'Satış Planı', status: 'in-progress', progress: 80 },
          { name: 'Reklam Kampanyası', status: 'in-progress', progress: 55 },
          { name: 'Distribütör Ağı', status: 'pending', progress: 10 }
        ]
      })
    },
    production: {
      type: ProcessSchema,
      default: () => ({
        title: 'Üretim Süreçleri',
        icon: 'now-ui-icons objects_spaceship',
        color: 'warning',
        items: [
          { name: 'Üretim Planı', status: 'completed', progress: 100 },
          { name: 'Malzeme Tedarik', status: 'in-progress', progress: 90 },
          { name: 'Kalite Kontrol', status: 'in-progress', progress: 70 },
          { name: 'Paketleme', status: 'pending', progress: 30 }
        ]
      })
    }
  },
  
  // Meta veriler
  isActive: {
    type: Boolean,
    default: true
  },
  totalProgress: {
    type: Number,
    default: 0
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  tags: [{
    type: String,
    trim: true
  }],
  
  // Tarih bilgileri
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: String,
    required: true
  },
  updatedBy: {
    type: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexler
PanelSchema.index({ userId: 1, createdAt: -1 });
PanelSchema.index({ username: 1 });
PanelSchema.index({ isActive: 1 });
PanelSchema.index({ 'selectedProject': 1 });
PanelSchema.index({ 'selectedCategory': 1 });

// Middleware - Save öncesi
PanelSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Toplam progress hesapla
  this.calculateTotalProgress();
  
  next();
});

// Methods
PanelSchema.methods.calculateTotalProgress = function() {
  let totalProgress = 0;
  let totalItems = 0;
  
  Object.keys(this.processes).forEach(processKey => {
    const process = this.processes[processKey];
    if (process && process.items) {
      process.items.forEach(item => {
        totalProgress += item.progress || 0;
        totalItems++;
      });
    }
  });
  
  this.totalProgress = totalItems > 0 ? Math.round(totalProgress / totalItems) : 0;
  return this.totalProgress;
};

PanelSchema.methods.updateProcessItem = function(processType, itemIndex, updateData) {
  if (this.processes[processType] && this.processes[processType].items[itemIndex]) {
    Object.assign(this.processes[processType].items[itemIndex], updateData);
    this.calculateTotalProgress();
    this.lastActivity = new Date();
    return true;
  }
  return false;
};

PanelSchema.methods.getProcessSummary = function() {
  const summary = {};
  
  Object.keys(this.processes).forEach(processKey => {
    const process = this.processes[processKey];
    if (process && process.items) {
      const completed = process.items.filter(item => item.status === 'completed').length;
      const inProgress = process.items.filter(item => item.status === 'in-progress').length;
      const pending = process.items.filter(item => item.status === 'pending').length;
      const total = process.items.length;
      
      summary[processKey] = {
        title: process.title,
        completed,
        inProgress,
        pending,
        total,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
      };
    }
  });
  
  return summary;
};

// Static methods
PanelSchema.statics.findByUserId = function(userId) {
  return this.find({ userId: userId, isActive: true })
    .populate('selectedCategory', 'name')
    .populate('selectedCustomer', 'name')
    .populate('selectedBrand', 'name')
    .populate('selectedProduct', 'name')
    .populate('selectedProject', 'name')
    .sort({ updatedAt: -1 });
};

PanelSchema.statics.getActiveCount = function() {
  return this.countDocuments({ isActive: true });
};

// Virtual fields
PanelSchema.virtual('completionPercentage').get(function() {
  return this.totalProgress;
});

PanelSchema.virtual('isCompleted').get(function() {
  return this.totalProgress >= 100;
});

PanelSchema.virtual('daysSinceCreation').get(function() {
  const now = new Date();
  const created = this.createdAt;
  const diffTime = Math.abs(now - created);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

module.exports = mongoose.model('Panel', PanelSchema);