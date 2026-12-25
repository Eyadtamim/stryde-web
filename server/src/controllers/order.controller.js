const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toOrderJSON } = require('../utils/serialize');
const {
  quote,
  deliveryLabel,
  deliveryEstimate,
  STATUS_STEP,
  MAX_QTY_PER_LINE,
  round2,
} = require('../utils/pricing');

async function nextOrderNumber() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = `STR-${Math.floor(10000 + Math.random() * 89999)}`;
    if (!(await Order.exists({ orderNumber: candidate }))) return candidate;
  }
  return `STR-${Date.now().toString().slice(-6)}`;
}

function paymentLabel({ method, brand, last4 }) {
  if (method === 'paypal') return 'PayPal';
  if (method === 'applepay') return 'Apple Pay';
  return `${brand || 'Card'} •••• ${last4 || '0000'}`;
}

async function buildLines(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw ApiError.badRequest('Your bag is empty');
  }

  const ids = [...new Set(rawItems.map((item) => String(item.productId || '')))].filter(Boolean);
  const products = await Product.find({ id: { $in: ids }, isActive: true });
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines = [];

  for (const raw of rawItems) {
    const product = byId.get(String(raw.productId || ''));
    if (!product) throw ApiError.badRequest(`Product ${raw.productId} is no longer available`);

    const size = String(raw.size || '');
    if (!product.sizes.includes(size)) {
      throw ApiError.badRequest(`Size ${size} is not available for ${product.name}`);
    }
    if (product.soldOut || (product.outOfStockSizes || []).includes(size)) {
      throw ApiError.badRequest(`${product.name} in size ${size} is out of stock`);
    }

    const qty = Math.min(MAX_QTY_PER_LINE, Math.max(1, Number(raw.qty) || 1));
    if (product.stock < qty) {
      throw ApiError.conflict(`Only ${product.stock} left of ${product.name} in size ${size}`);
    }

    lines.push({
      product,
      item: {
        product: product._id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        image: product.images?.[0] || '',
        price: product.price,
        size,
        color: String(raw.color || product.colors?.[0]?.name || 'Default'),
        qty,
      },
    });
  }

  return lines;
}

async function reserveStock(lines) {
  const reserved = [];

  for (const line of lines) {
    const result = await Product.updateOne(
      { id: line.item.productId, stock: { $gte: line.item.qty } },
      { $inc: { stock: -line.item.qty } },
    );

    if (result.modifiedCount === 0) {
      await Promise.all(
        reserved.map((entry) =>
          Product.updateOne({ id: entry.productId }, { $inc: { stock: entry.qty } }),
        ),
      );
      throw ApiError.conflict(`${line.item.name} in size ${line.item.size} just sold out`);
    }

    reserved.push({ productId: line.item.productId, qty: line.item.qty });
  }

  await Product.updateMany(
    { id: { $in: lines.map((line) => line.item.productId) }, stock: 0 },
    { $set: { soldOut: true } },
  );
}

const createOrder = asyncHandler(async (req, res) => {
  const { shipping, payment, promoCode } = req.body;
  const deliveryMethod = req.body.delivery?.method || req.body.delivery || 'standard';
  const lines = await buildLines(req.body.items);

  const subtotal = round2(lines.reduce((sum, line) => sum + line.item.price * line.item.qty, 0));
  const priced = quote({ subtotal, promoCode, deliveryMethod });

  await reserveStock(lines);

  const order = await Order.create({
    orderNumber: await nextOrderNumber(),
    user: req.user ? req.user._id : undefined,
    email: shipping.email,
    items: lines.map((line) => line.item),
    totals: {
      subtotal: priced.subtotal,
      discount: priced.discount,
      shippingCost: priced.shippingCost,
      total: priced.total,
    },
    promoCode: priced.promo ? priced.promo.code : null,
    delivery: {
      method: deliveryMethod,
      label: deliveryLabel(deliveryMethod),
      estimate: deliveryEstimate(deliveryMethod),
      cost: priced.shippingCost,
    },
    shipping,
    payment: {
      method: payment.method,
      label: paymentLabel(payment),
      last4: payment.last4 || '',
    },
    status: 'Confirmed',
    statusStep: STATUS_STEP.Confirmed,
  });

  if (req.user) {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], promo: null });
  }

  res.status(201).json({ order: toOrderJSON(order) });
});

const listMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const [items, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments({ user: req.user._id }),
  ]);

  res.json({ items: items.map(toOrderJSON), page, limit, total });
});

const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw ApiError.notFound('Order not found');

  const isOwner = req.user && order.user && String(order.user) === String(req.user._id);
  const isAdmin = req.user && req.user.role === 'admin';
  const emailMatches =
    req.query.email && String(req.query.email).toLowerCase() === String(order.email).toLowerCase();

  if (!isOwner && !isAdmin && !emailMatches) {
    throw ApiError.forbidden('You do not have access to this order');
  }

  res.json({ order: toOrderJSON(order) });
});

const listAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.email) filter.email = String(req.query.email).toLowerCase();

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ items: items.map(toOrderJSON), page, limit, total });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) throw ApiError.notFound('Order not found');

  order.status = req.body.status;
  order.statusStep = STATUS_STEP[req.body.status] ?? order.statusStep;
  if (req.body.notes !== undefined) order.notes = req.body.notes;
  await order.save();

  res.json({ order: toOrderJSON(order) });
});

module.exports = { createOrder, listMyOrders, getOrder, listAllOrders, updateOrderStatus };
