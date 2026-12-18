const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const auth = require('../middleware/auth');
const { analyse } = require('../controllers/analysisController');

// 10 analyses per user per 10 minutes. This protects your API bill.
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { message: 'Too many analyses. Please wait a few minutes and try again.' },
});

router.use(auth); // must run first so req.user exists for the limiter
router.post('/', limiter, analyse); // POST because it triggers work and costs money

module.exports = router;