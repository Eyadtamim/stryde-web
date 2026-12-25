const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productId: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: '' },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    size: { type: String, required: true },
    color: { type: String, default: '' },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const shippingSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    apt: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    governorate: { type: String, default: '', trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    saveAddress: { type: Boolean, default: false },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    items: { type: [orderItemSchema], validate: (items) => items.length > 0 },
    totals: {
      subtotal: { type: Number, required: true, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      shippingCost: { type: Number, default: 0, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    promoCode: { type: String, default: null },
    delivery: {
      method: { type: String, enum: ['standard', 'express'], required: true },
      label: { type: String, required: true },
      estimate: { type: String, required: true },
      cost: { type: Number, default: 0, min: 0 },
    },
    shipping: { type: shippingSchema, required: true },
    payment: {
      method: { type: String, enum: ['card', 'paypal', 'applepay'], required: true },
      label: { type: String, required: true },
      last4: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Confirmed',
      index: true,
    },
    statusStep: { type: Number, default: 0, min: 0, max: 3 },
    notes: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Order', orderSchema);
