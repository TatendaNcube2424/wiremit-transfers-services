require('dotenv').config();

const db = require('./db');
const createApp = require('./app');

db.on('error', (error) => console.error('Idle database connection failed:', error.message));

const port = process.env.PORT || 3000;
createApp(db).listen(port, () => console.log(`Wiremit API listening on port ${port}`));
