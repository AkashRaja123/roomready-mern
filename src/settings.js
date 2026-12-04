'use strict';
const path = require('path');

/** 
 * The app's settings, read from the environment. This is the only file that reads process.env;
 * server.js calls loadSettings() once at start-up.
 */
function loadSettings() {
  const env = process.env;
  return Object.freeze({
    mongodbUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/roomready',
    host: env.HOST || '127.0.0.1',
    port: Number(env.PORT || 8080),
    seedDir: env.SEED_DIR || path.join(__dirname,'..','seed'),
    inspectionRequiredFor: (env.INSPECTION_REQUIRED_FOR || 'Standard,Deluxe,Suite').split(',').map((t) => t.trim())
      .filter(Boolean),
    stallAfterMinutes: Number(env.STALL_AFTER_MINUTES || 60),
  });
}

module.exports = { loadSettings };