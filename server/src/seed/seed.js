const env = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const User = require('../models/User');
const catalog = require('./catalog.json');

async function upsertUser({ email, password, firstName, lastName, role }) {
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = role;
    await existing.save();
    return { user: existing, created: false };
  }
  const user = await User.create({ email, password, firstName, lastName, role, provider: 'local' });
  return { user, created: true };
}

async function run() {
  const reset = process.argv.includes('--reset');
  await connectDatabase();
  console.log(`[seed] connected to ${env.mongoUri}`);

  if (reset) {
    await Promise.all([
      Product.deleteMany({}),
      Category.deleteMany({}),
      Order.deleteMany({}),
      Cart.deleteMany({}),
    ]);
    console.log('[seed] cleared products, categories, orders and carts');
  }

  for (const category of catalog.categories) {
    await Category.findOneAndUpdate(
      { slug: category.slug },
      { slug: category.slug, title: category.title, tagline: category.tagline, order: category.order },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  console.log(`[seed] categories: ${catalog.categories.length}`);

  for (const product of catalog.products) {
    const { id, ...rest } = product;
    await Product.findOneAndUpdate(
      { id },
      { ...rest, id, createdAt: new Date(product.createdAt) },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  console.log(`[seed] products: ${catalog.products.length}`);

  const admin = await upsertUser({ ...env.seedAdmin, role: 'admin' });
  const customer = await upsertUser({ ...env.seedCustomer, role: 'customer' });
  console.log(
    `[seed] admin ${admin.user.email} (${admin.created ? 'created' : 'kept'}), customer ${customer.user.email} (${customer.created ? 'created' : 'kept'})`,
  );

  if (!admin.created) {
    console.log('[seed] existing admin password left untouched');
  }

  await disconnectDatabase();
  console.log('[seed] done');
}

run().catch(async (error) => {
  console.error('[seed] failed', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
