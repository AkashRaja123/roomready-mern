'use strict';
const rooms = require('./rooms/docs');
const checkouts = require('./checkouts/docs');
const assignments = require('./assignments/docs');
const inspections = require('./inspections/docs');

/**The OpenAPI 3 document, put together from each feature's own description.*/
const document = {
  openapi: '3.0.3',
  info: { title: 'RoomReady', version: '1.0.0', description: 'Housekeeping from checkout to a room ready for its next guest.' },
  tags: [
    { name: 'rooms', description: 'The board, one room, its history, and the housekeepers' },
    { name: 'checkouts', description: 'Guests leaving' },
    { name: 'assignments', description: 'Cleans: assigned, started, finished' },
    { name: 'inspections', description: 'Inspections, and rooms becoming ready' },
  ],
  paths: { ...rooms.paths, ...checkouts.paths, ...assignments.paths, ...inspections.paths },
};

module.exports = { document };
