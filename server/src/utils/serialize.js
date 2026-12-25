function toUserJSON(user) {
  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone || '',
    dob: user.dob || '',
    country: user.country || 'Egypt',
    role: user.role,
    provider: user.provider,
    memberSince: (user.createdAt || new Date()).toISOString(),
  };
}

function toProductJSON(product) {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    type: product.type,
    gender: product.gender,
    collections: product.collections || [],
    price: product.price,
    oldPrice: product.oldPrice ?? null,
    badge: product.badge || null,
    bestSeller: Boolean(product.bestSeller),
    soldOut: Boolean(product.soldOut),
    description: product.description || '',
    images: product.images || [],
    colors: (product.colors || []).map((color) => ({ name: color.name, hex: color.hex })),
    colorTags: product.colorTags || [],
    sizes: product.sizes || [],
    outOfStockSizes: product.outOfStockSizes || [],
    stock: product.stock,
    featuredOrder: product.featuredOrder ?? 0,
    createdAt: (product.createdAt || new Date()).toISOString(),
  };
}

function toOrderJSON(order) {
  return {
    id: order.orderNumber,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt.toISOString(),
    email: order.email,
    shipping: {
      email: order.shipping.email,
      phone: order.shipping.phone,
      firstName: order.shipping.firstName,
      lastName: order.shipping.lastName,
      street: order.shipping.street,
      apt: order.shipping.apt || '',
      city: order.shipping.city,
      governorate: order.shipping.governorate || '',
      postalCode: order.shipping.postalCode,
      country: order.shipping.country,
      saveAddress: Boolean(order.shipping.saveAddress),
    },
    delivery: order.delivery.method,
    deliveryLabel: order.delivery.label,
    deliveryEstimate: order.delivery.estimate,
    paymentLabel: order.payment.label,
    paymentLast4: order.payment.last4 || '',
    items: (order.items || []).map((item) => ({
      productId: item.productId,
      slug: item.slug,
      name: item.name,
      category: item.category,
      image: item.image,
      price: item.price,
      size: item.size,
      color: item.color,
      qty: item.qty,
    })),
    subtotal: order.totals.subtotal,
    discount: order.totals.discount,
    promoCode: order.promoCode || null,
    shippingCost: order.totals.shippingCost,
    total: order.totals.total,
    status: order.status,
    statusStep: order.statusStep,
  };
}

function toCartJSON(cart) {
  if (!cart) return { items: [], promo: null };
  return {
    items: (cart.items || []).map((item) => ({
      key: item.key,
      productId: item.productId,
      slug: item.slug,
      name: item.name,
      category: item.category,
      image: item.image,
      price: item.price,
      size: item.size,
      color: item.color,
      qty: item.qty,
    })),
    promo:
      cart.promo && cart.promo.code && typeof cart.promo.percent === 'number'
        ? { code: cart.promo.code, percent: cart.promo.percent, label: cart.promo.label }
        : null,
  };
}

function toCategoryJSON(category, productCount) {
  return {
    slug: category.slug,
    title: category.title,
    tagline: category.tagline,
    order: category.order ?? 0,
    productCount,
  };
}

module.exports = { toUserJSON, toProductJSON, toOrderJSON, toCartJSON, toCategoryJSON };
