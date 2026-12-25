const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productId: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: '' },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    size: { type: String, required: true },
    color: { type: String, default: '' },
    qty: { type: Number, required: true, min: 1, max: 10 },
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
    promo: {
      code: { type: String },
      percent: { type: Number },
      label: { type: String },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Cart', cartSchema);
