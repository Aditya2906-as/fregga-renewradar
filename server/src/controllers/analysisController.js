const Subscription = require('../models/Subscription');
const { buildFacts } = require('../services/analysisFacts');
const { ruleReport } = require('../services/ruleAnalyser');
const { aiReport } = require('../services/aiAnalyser');

exports.analyse = async (req, res, next) => {
  try {
    const subs = await Subscription.find({ user: req.user._id, status: 'active' }).lean();
    const facts = buildFacts(subs);

    let report;
    let source = 'rules';
    let notice;

    if (facts.activeCount > 0 && process.env.GROQ_API_KEY) {
      try {
        report = await aiReport(facts);
        source = 'ai';
      } catch (err) {
        console.error('AI analyser failed:', err.message); // log it, but do not leak details to the client
        notice = 'The AI service was unavailable, so this is a rule-based analysis.';
      }
    }
    if (!report) report = ruleReport(facts);

    res.json({
      source,
      notice,
      generatedAt: new Date().toISOString(),
      healthScore: facts.activeCount ? facts.healthScore : null,
      monthlyTotal: facts.monthlyTotal,
      potentialMonthlySavings: facts.lowUsageSpend,
      ...report,
    });
  } catch (e) { next(e); }
};