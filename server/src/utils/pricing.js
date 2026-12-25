const PROMO_CODES = {
  STRYDE10: { percent: 0.1, label: '10% off' },
  WELCOME15: { percent: 0.15, label: '15% off' },
  RUN20: { percent: 0.2, label: '20% off' },
};

const FREE_SHIPPING_THRESHOLD = 75;
const STANDARD_SHIPPING_FEE = 7.95;
const EXPRESS_SHIPPING_FEE = 12;
const MAX_QTY_PER_LINE = 10;

const DELIVERY_METHODS = ['standard', 'express'];
const PAYMENT_METHODS = ['card', 'paypal', 'applepay'];
const ORDER_STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const STATUS_STEP = { Confirmed: 0, Packed: 1, Shipped: 2, Delivered: 3, Cancelled: 0 };

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function resolvePromo(code) {
  if (!code) return null;
  const normalized = String(code).trim().toUpperCase();
  const found = PROMO_CODES[normalized];
  return found ? { code: normalized, percent: found.percent, label: found.label } : null;
}

function shippingCostFor(subtotal, method) {
  if (subtotal <= 0) return 0;
  if (method === 'express') return EXPRESS_SHIPPING_FEE;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}

function deliveryLabel(method) {
  return method === 'express' ? 'Express delivery' : 'Standard delivery';
}

function deliverySpeed(method) {
  return method === 'express' ? '1-2 business days' : '3-5 business days';
}

function addBusinessDays(start, days) {
  const date = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) added += 1;
  }
  return date;
}

function deliveryEstimate(method, from = new Date()) {
  const span = method === 'express' ? [1, 2] : [3, 5];
  const first = addBusinessDays(from, span[0]);
  const last = addBusinessDays(from, span[1]);
  const month = (date) => date.toLocaleDateString('en-US', { month: 'short' });
  const range =
    first.getMonth() === last.getMonth()
      ? `${month(first)} ${first.getDate()} - ${last.getDate()}`
      : `${month(first)} ${first.getDate()} - ${month(last)} ${last.getDate()}`;
  return `Arrives ${range}`;
}

function quote({ subtotal, promoCode, deliveryMethod }) {
  const promo = resolvePromo(promoCode);
  const cleanSubtotal = round2(subtotal);
  const discount = promo ? round2(cleanSubtotal * promo.percent) : 0;
  const shippingCost = shippingCostFor(round2(cleanSubtotal - discount), deliveryMethod);
  return {
    subtotal: cleanSubtotal,
    discount,
    shippingCost,
    total: round2(cleanSubtotal - discount + shippingCost),
    promo,
  };
}

module.exports = {
  PROMO_CODES,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  EXPRESS_SHIPPING_FEE,
  MAX_QTY_PER_LINE,
  DELIVERY_METHODS,
  PAYMENT_METHODS,
  ORDER_STATUSES,
  STATUS_STEP,
  round2,
  resolvePromo,
  shippingCostFor,
  deliveryLabel,
  deliverySpeed,
  deliveryEstimate,
  quote,
};
