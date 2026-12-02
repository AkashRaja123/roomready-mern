'use strict';
const { refusal, problem, ok, pathParam } = require('../docs');

const property = pathParam('property', 'The property slug, e.g. harbour-view');
const no = pathParam('no', 'The room number, e.g. 214');
const noSuchProperty = (p) => refusal('No such property',
  problem(404, '/errors/no-such-property', 'No such property', 'There is no property sea-view', p));

const paths = {
  '/properties/{property}/rooms': {
    get: {
      tags: ['rooms'],
      summary: 'The board: every room and its state, optionally one floor, state and/or type',
      parameters: [property,
        { name: 'floor', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 4 } },
        { name: 'state', in: 'query', schema: { type: 'string', enum: ['occupied', 'dirty', 'assigned', 'cleaning', 'toinspect', 'ready', 'out_of_order'] } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['Standard', 'Deluxe', 'Suite'] } }],
      responses: {
        200: ok('The board', {
          property: 'harbour-view', ready: 0, dirty: 1,
          rooms: [{ no: '214', floor: 2, type: 'Deluxe', state: 'dirty', assignedTo: null }],
        }),
        400: refusal('A filter is not valid', problem(400, '/errors/validation', 'Invalid request', 
        'The request is not valid', '/properties/harbour-view/rooms', { errors: [{ field: 'state', message: 'Invalid enum value' }] })),
        404: noSuchProperty('/properties/sea-view/rooms'),
      },
    },
  },
  '/properties/{property}/rooms/{no}': {
    get: {
      tags: ['rooms'],
      summary: 'One room and its state',
      parameters: [property, no],
      responses: {
        200: ok('The room', { no: '214', floor: 2, type: 'Deluxe', state: 'cleaning', assignedTo: 'Sunita', sinceMinutes: 12 }),
        404: refusal('The property or the room does not exist',
          problem(404, '/errors/no-such-property', 'No such property', 'There is no property sea-view', '/properties/sea-view/rooms/214'),
          problem(404, '/errors/no-such-room', 'No such room', 'There is no room 999 in this property', '/properties/harbour-view/rooms/999')),
      },
    },
  },
  '/properties/{property}/rooms/{no}/history': {
    get: {
      tags: ['rooms'],
      summary: "One stay's events in the room, in time order (default: the current stay)",
      parameters: [property, no, { name: 'stay', in: 'query', schema: { type: 'string' }, description: 'A stay id, e.g. ST0045' }],
      responses: {
        200: ok('The history', {
          room: '214',
          events: [{ at: '2026-09-28T10:40:00Z', kind: 'checked_out' },
            { at: '2026-09-28T10:52:00Z', kind: 'assigned', housekeeper: 'HK03' }],
        }),
        400: refusal('The stay is empty',problem(400, '/errors/validation', 'Invalid request', 
        'The request is not valid', '/properties/harbour-view/rooms/214/history', { errors: [{ field: 'stay', message: 'Required' }] })),
        404: refusal('The property or the room does not exist',
          problem(404, '/errors/no-such-property', 'No such property', 'There is no property sea-view', '/properties/sea-view/rooms/214/history'),
          problem(404, '/errors/no-such-room', 'No such room', 'There is no room 999 in this property', '/properties/harbour-view/rooms/999/history')),
      },
    },
  },
  '/properties/{property}/housekeepers': {
    get: {
      tags: ['rooms'],
      summary: 'The housekeepers, each with the room of her open assignment',
      parameters: [property],
      responses: {
        200: ok('The housekeepers', { housekeepers: [{ id: 'HK03', name: 'Sunita', openAssignment: '214' }] }),
        404: noSuchProperty('/properties/sea-view/housekeepers'),
      },
    },
  },
};

module.exports = { paths };
