const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const ApiError = require('./utils/ApiError');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');
const { globalLimiter } = require('./middleware/rateLimit');

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(
  cors({
    origin(origin, done) {
      if (!origin || env.corsOrigins.includes(origin)) return done(null, true);
      return done(ApiError.forbidden(`Origin ${origin} is not allowed`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!env.isProduction) app.use(morgan('dev'));

app.use(globalLimiter);
app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d', index: false }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()), env: env.nodeEnv });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
