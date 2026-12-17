require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

connectDB(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('Server running')))
  .catch((err) => { console.error(err); process.exit(1); });