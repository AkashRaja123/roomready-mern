'use strict';
const { refusal, problem, ok } = require('../docs');

const paths = {
  '/inspections': {
    post: {
      tags: ['inspections'],
      summary: 'Somebody other than the cleaner inspects the room: a pass makes it ready, a fail makes it dirty again',
      requestBody: { required: true, content: { 'application/json': { example: { room: '214', inspector: 'HK01', result: 'pass' } } } },
      responses: {
        201: ok('Inspected', {
          inspectionId: 'IN077',room: '214',cleanedBy: 'Sunita',inspectedBy: 'Grace',result: 'pass',state: 'ready',
          readyAt: '2026-09-28T12:20:00Z',arrivalAt: '2026-09-28T13:00:00Z',marginMinutes: 40,
        }),
        400: refusal('The body fails validation',problem(400,'/errors/validation','Invalid request',
            'The request is not valid','/inspections',{ errors: [{ field: 'result', message: 'Invalid enum value' }] })),
        404: refusal('The room or the inspector does not exist',
          problem(404, '/errors/no-such-room', 'No such room', 'There is no room 999 in this property', '/inspections'),
          problem(404, '/errors/no-such-housekeeper', 'No such housekeeper', 'There is no housekeeper HK99', '/inspections')),
        409: refusal('The room is not waiting for inspection, or the inspector cleaned it',
          problem(409, '/errors/step-skipped', 'Step skipped', 'The room is cleaning; first it needs: finish', '/inspections',
            { state: 'cleaning', needs: 'finish' }),
          problem(409, '/errors/self-inspection','Self-inspection',
            'The inspector cleaned this room; somebody else must inspect it','/inspections')),
      },
    },
  },
};

module.exports = { paths };
