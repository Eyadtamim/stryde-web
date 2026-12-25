const mongoose = require('mongoose');

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, index: true },
    type: { type: String, enum: ['Sneakers', 'Running', 'Apparel'], required: true },
    gender: { type: String, enum: ['Women', 'Men', 'Kids'], required: true, index: true },
    collections: { type: [String], default: [], index: true },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, min: 0 },
    badge: { type: String, enum: ['NEW', 'BEST SELLER', 'EXCLUSIVE', 'SOLD OUT'] },
    bestSeller: { type: Boolean, default: false },
    soldOut: { type: Boolean, default: false },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    images: { type: [String], default: [] },
    colors: { type: [colorSchema], default: [] },
    colorTags: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    outOfStockSizes: { type: [String], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    featuredOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    createdAt: { type: Date, default: Date.now },
  },
  { id: false },
);

productSchema.index({ price: 1 });
productSchema.index({ name: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('Product', productSchema);
