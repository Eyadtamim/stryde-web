const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toCartJSON } = require('../utils/serialize');
const { resolvePromo, MAX_QTY_PER_LINE } = require('../utils/pricing');

async function normalizeItems(rawItems = []) {
  if (!Array.isArray(rawItems)) throw ApiError.badRequest('items must be an array');

  const ids = [...new Set(rawItems.map((item) => String(item.productId || '')))].filter(Boolean);
  const products = await Product.find({ id: { $in: ids }, isActive: true });
  const byId = new Map(products.map((product) => [product.id, product]));
  const merged = new Map();

  for (const raw of rawItems) {
    const product = byId.get(String(raw.productId || ''));
    if (!product) throw ApiError.badRequest(`Product ${raw.productId} is no longer available`);

    const size = String(raw.size || '');
    if (!product.sizes.includes(size)) {
      throw ApiError.badRequest(`Size ${size} is not available for ${product.name}`);
    }
    if ((product.outOfStockSizes || []).includes(size) || product.soldOut) {
      throw ApiError.badRequest(`${product.name} in size ${size} is out of stock`);
    }

    const color = String(raw.color || product.colors?.[0]?.name || 'Default');
    const qty = Math.min(MAX_QTY_PER_LINE, Math.max(1, Number(raw.qty) || 1));
    const key = `${product.id}__${size}__${color}`;
    const existing = merged.get(key);

    if (existing) {
      existing.qty = Math.min(MAX_QTY_PER_LINE, existing.qty + qty);
    } else {
      merged.set(key, {
        key,
        product: product._id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        image: product.images?.[0] || '',
        price: product.price,
        size,
        color,
        qty,
      });
    }
  }

  return [...merged.values()];
}

async function saveCart(userId, items, promoCode) {
  const promo = promoCode === null ? null : resolvePromo(promoCode);
  const cart = await Cart.findOneAndUpdate(
    { user: userId },
    { user: userId, items, promo },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return cart;
}

const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  res.json(toCartJSON(cart));
});

const replaceCart = asyncHandler(async (req, res) => {
  const items = await normalizeItems(req.body.items);
  const cart = await saveCart(req.user._id, items, req.body.promoCode ?? null);
  res.json(toCartJSON(cart));
});

const mergeCart = asyncHandler(async (req, res) => {
  const incoming = await normalizeItems(req.body.items);
  const existing = await Cart.findOne({ user: req.user._id });
  const current = existing ? toCartJSON(existing).items : [];
  const merged = await normalizeItems([...current, ...incoming]);
  const cart = await saveCart(req.user._id, merged, req.body.promoCode ?? existing?.promo?.code ?? null);
  res.json(toCartJSON(cart));
});

const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [], promo: null },
    { upsert: true, setDefaultsOnInsert: true },
  );
  res.json({ items: [], promo: null });
});

module.exports = { getCart, replaceCart, mergeCart, clearCart, normalizeItems };
