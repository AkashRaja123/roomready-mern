'use strict';
const { refusal, problem, ok, pathParam } = require('../docs');

const assignmentId = pathParam('assignmentId', 'The assignment id, e.g. AS001');
const noSuchAssignment = (p) => refusal('No such assignment',
  problem(404, '/errors/no-such-assignment', 'No such assignment', 'There is no assignment AS999', p));
const stepSkipped = (state, needs, p) => refusal('The room is not at this step',
  problem(409, '/errors/step-skipped', 'Step skipped', `The room is ${state}; first it needs: ${needs}`, p, { state, needs }));

const paths = {
  '/settings': {
    get: {
      tags: ['assignments'],
      summary: 'The live settings that steer the sequence (read-only)',
      responses: {
        200: ok('The settings', { inspectionRequiredFor: ['Standard', 'Deluxe', 'Suite'], stallAfterMinutes: 60 }),
      },
    },
  },
  '/assignments': {
    post: {
      tags: ['assignments'],
      summary: 'Give a dirty room to a housekeeper',
      requestBody: { required: true, content: { 'application/json': { example: { room: '214', housekeeper: 'HK03' } } } },
      responses: {
        201: ok('Assigned', { assignmentId: 'AS001', room: '214', assignedTo: 'Sunita', assignedAt: '2026-09-28T10:52:00Z' }),
        400: refusal('The body fails validation',problem(400, '/errors/validation', 'Invalid request',
            'The request is not valid', '/assignments', { errors: [{ field: 'housekeeper', message: 'Required' }] })),
        404: refusal('The room or the housekeeper does not exist',
          problem(404, '/errors/no-such-room', 'No such room', 'There is no room 999 in this property', '/assignments'),
          problem(404, '/errors/no-such-housekeeper', 'No such housekeeper', 'There is no housekeeper HK99', '/assignments')),
        409: refusal('The room is not dirty, or somebody already has it',
          problem(409, '/errors/step-skipped', 'Step skipped', 'The room is occupied; first it needs: checkout', '/assignments',
            { state: 'occupied', needs: 'checkout' }),
          problem(409, '/errors/already-assigned', 'Already assigned', 'The room already has an open assignment (Sunita)',
            '/assignments', { assignedTo: 'Sunita' })),
      },
    },
  },
  '/assignments/{assignmentId}/start': {
    post: {
      tags: ['assignments'],
      summary: 'The housekeeper starts cleaning the room',
      parameters: [assignmentId],
      responses: {
        200: ok('Started', { assignmentId: 'AS001', startedAt: '2026-09-28T10:55:00Z' }),
        404: noSuchAssignment('/assignments/AS999/start'),
        409: stepSkipped('cleaning', 'finish', '/assignments/AS001/start'),
      },
    },
  },
  '/assignments/{assignmentId}/finish': {
    post: {
      tags: ['assignments'],
      summary: 'The clean is done: its minutes are stored; the room waits for inspection, or is ready if its type needs none',
      parameters: [assignmentId],
      responses: {
        200: ok('Finished', { assignmentId: 'AS001', finishedAt: '2026-09-28T11:31:00Z', cleanMinutes: 36 }),
        404: noSuchAssignment('/assignments/AS999/finish'),
        409: stepSkipped('assigned', 'start', '/assignments/AS001/finish'),
      },
    },
  },
};

module.exports = { paths };
