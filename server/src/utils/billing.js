const { addWeeks, addMonths, addYears, startOfDay } = require('date-fns');

const STEP = {
  weekly: (d, n) => addWeeks(d, n),
  monthly: (d, n) => addMonths(d, n),
  quarterly: (d, n) => addMonths(d, 3 * n),
  yearly: (d, n) => addYears(d, n),
};

const MONTHLY_FACTOR = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };

const round2 = (n) => Math.round(n * 100) / 100;

// Always step from the ORIGINAL start date (start + n cycles) instead of
// adding one cycle to the previous result. This avoids drift:
// Jan 31 -> Feb 29 -> Mar 31 (not Mar 29).
function nextRenewal(startDate, cycle, from = new Date()) {
  const today = startOfDay(from);
  const start = startOfDay(new Date(startDate));
  let n = 0;
  let next = start;
  while (next < today) {
    n += 1;
    next = STEP[cycle](start, n);
  }
  return next;
}

function monthlyCost(cost, cycle) {
  return round2(cost * MONTHLY_FACTOR[cycle]);
}

module.exports = { nextRenewal, monthlyCost, round2 };