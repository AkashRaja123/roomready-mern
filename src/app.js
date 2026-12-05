'use strict';
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const db = require('./db');
const log = require('./log');
const { document } = require('./openapi');
const roomRepository = require('./rooms/repository');
const { makeRoomService } = require('./rooms/service');
const { makeRoomRouter } = require('./rooms/router');
const checkoutRepository = require('./checkouts/repository');
const assignmentRepository = require('./assignments/repository');
const inspectionRepository = require('./inspections/repository');
const eventRepository = require('./events/repository');
const { makeInspectionService } = require('./inspections/service');
const { makeInspectionRouter } = require('./inspections/router');
const { makeAssignmentService } = require('./assignments/service');
const { makeAssignmentRouter } = require('./assignments/router');
const { makeCheckoutService } = require('./checkouts/service');
const { makeCheckoutRouter } = require('./checkouts/router');
const { makeLastRoute, errorHandler } = require('./errors/middleware');
const { Unavailable } = require('./errors');

/**Builds the Express app. It never connects to the database and never listens: server.js and tests do that.*/
function createApp({ settings, clock }) {
  const app = express();
  app.use(log.requests);
  app.use(express.json());
  const { inTransaction } = db;
  const rooms = makeRoomService({
    repository: roomRepository, assignments: assignmentRepository, events: eventRepository, clock,
  });
    const assignments = makeAssignmentService({
    assignments: assignmentRepository, rooms: roomRepository, events: eventRepository, settings, clock, inTransaction,
  });
  const inspections = makeInspectionService({
    inspections: inspectionRepository, assignments: assignmentRepository, rooms: roomRepository, events: eventRepository, clock, inTransaction,
    clock, inTransaction,
  });
  const checkouts = makeCheckoutService({
  checkouts: checkoutRepository, rooms: roomRepository, events: eventRepository, clock, inTransaction,
  });
  app.use(makeRoomRouter(rooms));
  app.get('/openapi.json', (req, res) => res.json(document));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(document));
  app.use(makeCheckoutRouter(checkouts));
  app.use(makeAssignmentRouter(assignments));
  app.use(makeInspectionRouter(inspections));
  app.use(errorHandler);
  // Up only while the database answers: a container check can trust it.
  app.get('/healthz', async (req, res) => {
    await db.ping().catch(() => {
      throw new Unavailable();
    });
    res.json({ status: 'ok' });
  });
  app.use(makeLastRoute(document.paths));
  return app;
}

module.exports = { createApp };
