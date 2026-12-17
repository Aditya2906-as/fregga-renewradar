const { differenceInCalendarDays } = require('date-fns');
const Subscription = require('../models/Subscription');
const { nextRenewal, monthlyCost, round2 } = require('../utils/billing');

const FIELDS = ['name', 'cost', 'cycle', 'startDate', 'category', 'usage', 'notes'];
const pick = (obj) => Object.fromEntries(FIELDS.filter((f) => obj[f] !== undefined).map((f) => [f, obj[f]]));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Adds computed fields. These are NOT stored, so they never go stale.
const decorate = (doc) => {
  const s = doc.toObject();
  s.monthlyCost = monthlyCost(s.cost, s.cycle);
  s.nextRenewal = s.status === 'active' ? nextRenewal(s.startDate, s.cycle) : null;
  return s;
};

exports.list = async (req, res, next) => {
  try {
    const { status, category, q, sort } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };

    const dbSort = { name: { name: 1 }, cost: { cost: -1 }, newest: { createdAt: -1 } }[sort] || { name: 1 };
    let subs = (await Subscription.find(filter).sort(dbSort)).map(decorate);

    if (sort === 'renewal') {
      subs.sort((a, b) => (a.nextRenewal ?? Infinity) - (b.nextRenewal ?? Infinity));
    }
    res.json(subs);
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const sub = await Subscription.create({ ...pick(req.body), user: req.user._id });
    res.status(201).json(decorate(sub));
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const sub = await Subscription.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!sub) return res.status(404).json({ message: 'Subscription not found' });
    res.json(decorate(sub));
  } catch (e) { next(e); }
};

exports.setStatus = async (req, res, next) => {
  try {
    const sub = await Subscription.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!sub) return res.status(404).json({ message: 'Subscription not found' });
    res.json(decorate(sub));
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const sub = await Subscription.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!sub) return res.status(404).json({ message: 'Subscription not found' });
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
};

exports.insights = async (req, res, next) => {
  try {
    const active = (await Subscription.find({ user: req.user._id, status: 'active' })).map(decorate);

    const monthlyTotal = round2(active.reduce((sum, s) => sum + s.monthlyCost, 0));

    const catMap = {};
    active.forEach((s) => { catMap[s.category] = round2((catMap[s.category] || 0) + s.monthlyCost); });
    const byCategory = Object.entries(catMap)
      .map(([category, monthly]) => ({ category, monthly }))
      .sort((a, b) => b.monthly - a.monthly);

    const upcoming = active
      .map((s) => ({
        _id: s._id, name: s.name, cost: s.cost, cycle: s.cycle,
        nextRenewal: s.nextRenewal,
        daysLeft: differenceInCalendarDays(s.nextRenewal, new Date()),
      }))
      .filter((s) => s.daysLeft <= 30)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const reviewItems = active
      .filter((s) => s.usage <= 2)
      .sort((a, b) => b.monthlyCost - a.monthlyCost)
      .map((s) => ({ _id: s._id, name: s.name, usage: s.usage, monthlyCost: s.monthlyCost }));

    res.json({
      activeCount: active.length,
      monthlyTotal,
      yearlyTotal: round2(monthlyTotal * 12),
      byCategory,
      upcoming,
      review: {
        items: reviewItems,
        potentialMonthlySavings: round2(reviewItems.reduce((sum, s) => sum + s.monthlyCost, 0)),
      },
    });
  } catch (e) { next(e); }
};