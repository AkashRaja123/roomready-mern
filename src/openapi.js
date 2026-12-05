'use strict';
const rooms = require('./rooms/docs');
const checkouts = require('./checkouts/docs');
const assignments = require('./assignments/docs');
const inspections = require('./inspections/docs');
const { ok, refusal, problem } = require('./docs');

const health = {
  '/healthz': {
    get: {
      tags: ['health'],
      summary: 'Up, and the database answers',
      responses: {
        200: ok('The app and its database are up', { status: 'ok' }),
        503: refusal('The database cannot be reached',
          problem(503, '/errors/unavailable', 'Unavailable', 'The database cannot be reached', '/healthz')),
      },
    },
  },
};

/**The OpenAPI 3 document, put together from each feature's own description.*/
const document = {
  openapi: '3.0.3',
  info: { title: 'RoomReady', version: '1.0.0', description: 'Housekeeping from checkout to a room ready for its next guest.' },
  tags: [
    { name: 'rooms', description: 'The board, one room, its history, and the housekeepers' },
    { name: 'checkouts', description: 'Guests leaving' },
    { name: 'assignments', description: 'Cleans: assigned, started, finished' },
    { name: 'inspections', description: 'Inspections, and rooms becoming ready' },
    { name: 'health', description: 'Whether the app is up' },
  ],
  paths: { ...rooms.paths, ...checkouts.paths, ...assignments.paths, ...inspections.paths, ...health },
};

module.exports = { document };
