const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const c = require('../controllers/subscriptionController');
const { CYCLES, CATEGORIES, STATUSES } = require('../constants');

const rules = [
  body('name').trim().notEmpty().isLength({ max: 80 }),
  body('cost').isFloat({ min: 0 }),
  body('cycle').isIn(CYCLES),
  body('startDate').isISO8601(),
  body('category').optional().isIn(CATEGORIES),
  body('usage').optional().isInt({ min: 1, max: 5 }),
];

router.use(auth);
router.get('/insights', c.insights); // must stay above '/:id'
router.get('/', c.list);
router.post('/', rules, validate, c.create);
router.put('/:id', rules, validate, c.update);
router.patch('/:id/status', body('status').isIn(STATUSES), validate, c.setStatus);
router.delete('/:id', c.remove);

module.exports = router;