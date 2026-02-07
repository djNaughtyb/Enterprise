const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
const { createSubscription, handleWebhook } = require('./stripe/controller');
const { pushToGitHub } = require('./utils/githubSync');
const { ssoLogin } = require('./auth/controller');
const { auditLog } = require('./compliance/controller');
const { deleteUserData } = require('./compliance/controller');
const { getMetrics } = require('./monitoring/controller');
const { checkZeroTrust } = require('./auth/middleware');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

app.use(cors());
app.use(express.json());

// Rate limiting per tenant
const tenantLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  keyGenerator: (req) => req.headers['x-tenant-id'] || req.ip
});
app.use(tenantLimiter);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => logger.info('MongoDB connected'))
  .catch(err => logger.error('MongoDB error:', err));

app.get('/', (req, res) => res.send('Enterprise Backend is running 🚀'));

app.post('/api/auth/sso/login', ssoLogin);
app.post('/api/auth/signup', ssoLogin);
app.post('/api/auth/login', ssoLogin);
app.post('/api/stripe/create-subscription', createSubscription);
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), handleWebhook);
app.post('/api/github/push', pushToGitHub);
app.post('/api/compliance/audit', auditLog);
app.post('/api/compliance/delete-data', deleteUserData);
app.get('/api/monitoring/metrics', getMetrics);
app.get('/api/tenants', checkZeroTrust, (req, res) => res.json({ tenants: ['tenant1', 'tenant2'] }));

app.listen(PORT, () => {
  logger.info(`Enterprise Backend running on port ${PORT}`);
});
