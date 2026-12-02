'use strict';
const { refusal, problem, ok } = require('../docs');

const paths = {
  '/checkouts': {
    post: {
      tags: ['checkouts'],
      summary: 'The guest has left: the room becomes dirty',
      requestBody: {
        required: true,
        content: { 'application/json': { example: { room: '214', at: '2026-09-28T10:40:00Z', arrivalAt: '2026-09-28T13:00:00Z' } } },
      },
      responses: {
        201: ok('Checked out', { stayId: 'ST0045', room: '214', checkedOutAt: '2026-09-28T10:40:00Z', state: 'dirty' }),
        400: refusal('The body fails validation, or the room has no guest',
          problem(400, '/errors/validation', 'Invalid request', 'The request is not valid', '/checkouts',
            { errors: [{ field: 'at', message: 'must not be in the future' }] }),
          problem(400, '/errors/room-not-occupied', 'Room not occupied', 'Room 214 has no guest to check out', '/checkouts')),
        404: refusal('No such room',problem(404, '/errors/no-such-room', 'No such room', 'There is no room 999 in this property', '/checkouts')),
      },
    },
  },
};

module.exports = { paths };
