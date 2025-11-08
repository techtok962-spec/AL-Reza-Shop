const serverless = require('serverless-http');
// Require the Express app we already export from backend/index.js
const app = require('../backend/index');

// Wrap the Express app as a serverless handler
module.exports = serverless(app);
