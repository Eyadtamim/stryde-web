const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const { toProductJSON } = require('../utils/serialize');

const SORTS = {
  featured: { featuredOrder: 1, createdAt: -1 },
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  name: { name: 1 },
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter(query, { includeInactive = false } = {}) {
  const filter = {};
  if (!includeInactive) filter.isActive = true;

  if (query.search) {
    const term = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: term },
      { description: term },
      { category: term },
      { type: term },
      { colorTags: term },
      { collections: term },
    ];
  }

  if (query.category) filter.category = new RegExp(`^${escapeRegex(query.category)}$`, 'i');
  if (query.type) filter.type = query.type;
  if (query.gender) filter.gender = query.gender;
  if (query.badge) filter.badge = query.badge;
  if (query.collection) filter.collections = query.collection;
  if (query.size) filter.sizes = query.size;
  if (query.color) filter.colorTags = query.color;
  if (query.bestSeller === 'true') filter.bestSeller = true;
  if (query.inStock === 'true') filter.soldOut = false;

  const minPrice = Number(query.minPrice);
  const maxPrice = Number(query.maxPrice);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    filter.price = {};
    if (Number.isFinite(minPrice)) filter.price.$gte = minPrice;
    if (Number.isFinite(maxPrice)) filter.price.$lte = maxPrice;
  }

  return filter;
}

const listProducts = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = buildFilter(req.query, { includeInactive });
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 24));
  const sort = SORTS[req.query.sort] || SORTS.featured;

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    items: items.map(toProductJSON),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

async function findProduct(identifier) {
  if (!identifier) return null;
  const byPublicId = await Product.findOne({ $or: [{ id: identifier }, { slug: identifier }] });
  if (byPublicId) return byPublicId;
  if (/^[a-f0-9]{24}$/i.test(identifier)) return Product.findById(identifier);
  return null;
}

const getProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.slug);
  if (!product || (!product.isActive && req.user?.role !== 'admin')) {
    throw ApiError.notFound('Product not found');
  }
  res.json({ product: toProductJSON(product) });
});

async function uniqueSlug(source, currentId) {
  const base = slugify(source) || `product-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (await Product.exists({ slug: candidate, id: { $ne: currentId } })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

async function uniqueProductId(source) {
  const base = `p-${slugify(source) || 'item'}`.slice(0, 60);
  let candidate = base;
  let counter = 1;
  while (await Product.exists({ id: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

const createProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  const slug = await uniqueSlug(body.slug || body.name);
  const id = body.id || (await uniqueProductId(body.name));

  const product = await Product.create({
    ...body,
    id,
    slug,
    images: body.images || [],
    colors: body.colors || [],
    colorTags: body.colorTags || [],
    sizes: body.sizes || [],
    outOfStockSizes: body.outOfStockSizes || [],
    collections: body.collections || [],
  });

  res.status(201).json({ product: toProductJSON(product) });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.slug);
  if (!product) throw ApiError.notFound('Product not found');

  const body = { ...req.body };
  delete body.id;
  delete body._id;
  delete body.createdAt;

  if (body.slug && body.slug !== product.slug) {
    body.slug = await uniqueSlug(body.slug, product.id);
  } else if (body.name && !body.slug && body.name !== product.name) {
    body.slug = await uniqueSlug(body.name, product.id);
  }

  Object.assign(product, body);
  await product.save();

  res.json({ product: toProductJSON(product) });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.slug);
  if (!product) throw ApiError.notFound('Product not found');

  if (req.query.hard === 'true') {
    await product.deleteOne();
    return res.json({ deleted: true, hard: true, id: product.id });
  }

  product.isActive = false;
  await product.save();
  return res.json({ deleted: true, hard: false, id: product.id });
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  findProduct,
};
