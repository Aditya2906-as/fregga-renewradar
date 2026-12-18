require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Subscription = require('../src/models/Subscription');

const DEMO = { name: 'Demo User', email: 'demo@renewradar.app', password: 'Demo@1234' };

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

// Prices are illustrative demo data. Overlapping Entertainment services and low usage
// ratings are deliberate, so the analyser has something to find.
const SUBS = [
  { name: 'Netflix',        cost: 649,   cycle: 'monthly',   category: 'Entertainment', usage: 1, startDate: daysAgo(40) },
  { name: 'Prime Video',    cost: 1499,  cycle: 'yearly',    category: 'Entertainment', usage: 2, startDate: daysAgo(200) },
  { name: 'Disney+ Hotstar',cost: 299,   cycle: 'monthly',   category: 'Entertainment', usage: 3, startDate: daysAgo(12) },
  { name: 'Spotify',        cost: 119,   cycle: 'monthly',   category: 'Music',         usage: 5, startDate: daysAgo(75) },
  { name: 'Google One',     cost: 1300,  cycle: 'yearly',    category: 'Cloud',         usage: 4, startDate: daysAgo(330) },
  { name: 'Notion',         cost: 800,   cycle: 'monthly',   category: 'Productivity',  usage: 4, startDate: daysAgo(20) },
  { name: 'Gym membership', cost: 3000,  cycle: 'quarterly', category: 'Fitness',       usage: 2, startDate: daysAgo(60) },
  { name: 'Online course',  cost: 499,   cycle: 'monthly',   category: 'Education',     usage: 3, startDate: daysAgo(100), status: 'paused' },
  { name: 'Old VPN',        cost: 250,   cycle: 'monthly',   category: 'Other',         usage: 1, startDate: daysAgo(300), status: 'cancelled' },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await User.deleteOne({ email: DEMO.email });
  const user = await User.create(DEMO); // the pre-save hook hashes the password
  await Subscription.deleteMany({ user: user._id });
  await Subscription.insertMany(SUBS.map((s) => ({ ...s, user: user._id })));
  console.log(`Seeded ${SUBS.length} subscriptions for ${DEMO.email} / ${DEMO.password}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });