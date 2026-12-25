require('dotenv').config();
const path = require('path');

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const port = Number(process.env.PORT || 5000);
const flag = (name, fallback) => (process.env[name] ?? fallback) === 'true';

const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'dev-only-secret-change-me');

if (!jwtSecret) {
  throw new Error('JWT_SECRET must be set when NODE_ENV=production');
}

const env = {
  nodeEnv,
  isProduction,
  port,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/stryde',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  publicUrl: (process.env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024),
  allowDemoGoogle: flag('ALLOW_DEMO_GOOGLE', String(!isProduction)),
  exposeResetCodes: flag('EXPOSE_RESET_CODES', String(!isProduction)),
  seedAdmin: {
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@stryde.local').toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin123!',
    firstName: process.env.SEED_ADMIN_FIRST_NAME || 'Store',
    lastName: process.env.SEED_ADMIN_LAST_NAME || 'Admin',
  },
  seedCustomer: {
    email: (process.env.SEED_CUSTOMER_EMAIL || 'ziad@example.com').toLowerCase(),
    password: process.env.SEED_CUSTOMER_PASSWORD || 'stryde123',
    firstName: process.env.SEED_CUSTOMER_FIRST_NAME || 'Ziad',
    lastName: process.env.SEED_CUSTOMER_LAST_NAME || 'As-Sahi',
  },
};

module.exports = env;
