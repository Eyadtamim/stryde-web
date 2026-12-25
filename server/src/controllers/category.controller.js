const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const { toCategoryJSON } = require('../utils/serialize');

const listCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1, title: 1 }),
    Product.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$collections' },
      { $group: { _id: '$collections', count: { $sum: 1 } } },
    ]),
  ]);

  const bestSellers = await Product.countDocuments({ isActive: true, bestSeller: true });
  const countBySlug = new Map(counts.map((entry) => [entry._id, entry.count]));
  countBySlug.set('bestsellers', bestSellers);

  res.json({
    items: categories.map((category) => toCategoryJSON(category, countBySlug.get(category.slug) || 0)),
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.title);
  const existing = await Category.findOne({ slug });
  if (existing) throw ApiError.conflict('A category with that slug already exists');

  const category = await Category.create({
    slug,
    title: req.body.title,
    tagline: req.body.tagline || '',
    order: req.body.order ?? 0,
  });

  res.status(201).json({ category: toCategoryJSON(category, 0) });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug });
  if (!category) throw ApiError.notFound('Category not found');

  if (req.body.title !== undefined) category.title = req.body.title;
  if (req.body.tagline !== undefined) category.tagline = req.body.tagline;
  if (req.body.order !== undefined) category.order = req.body.order;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;
  await category.save();

  res.json({ category: toCategoryJSON(category, 0) });
});

module.exports = { listCategories, createCategory, updateCategory };
