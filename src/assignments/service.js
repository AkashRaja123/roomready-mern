'use strict';
const { NoSuchRoom, NoSuchHousekeeper, NoSuchAssignment, StepSkipped, AlreadyAssigned } = require('../errors');
const { stateOf, NEEDS, marginOf } = require('../rooms/state');
const { wholeSecond, iso } = require('../time');
const log = require('../log');

const PROPERTY = 'harbour-view';

/** Where a room is now: the room, its current stay, the stay's open assignment and the derived state. */
async function whereIs({ rooms, assignments }, no) {
  const room = await rooms.room(PROPERTY, no);
  if (!room) throw new NoSuchRoom(no);
  const stay = await rooms.currentStay(PROPERTY, no);
  const open = stay ? (await assignments.openForStays(PROPERTY, [stay.stayId])).get(stay.stayId) : null;
  return { room, stay, open: open || null, state: stateOf(room, stay, open || null) };
}

/** The room must be in `wanted`; otherwise the step is skipped, saying where it is and what comes first. */
function mustBe(state, wanted) {
  if (state !== wanted) throw new StepSkipped(state, NEEDS[state]);
}

/**The event of a step of this assignment, done by its housekeeper. */
function eventOf(assignment, kind, at, data = {}) {
  return {
    propertyId: PROPERTY,roomId: assignment.roomId,stayId: assignment.stayId,assignmentId: assignment.assignmentId,
    kind, at, actorId: assignment.housekeeperId, data,
  };
}

/** Stamps the assignment and writes the step's event, in one transaction.*/
function stampWithEvent({ assignments, events, inTransaction }, assignment, fields, event) {
  return inTransaction(async (session) => {
    await assignments.stamp(assignment.assignmentId, fields, session);
    await events.record(event, session);
  });
}

/**
 * A clean of a room whose type needs no inspection: in one transaction the assignment is finished and closed, the stay
 * is stamped ready with its margin before arrival, and the finished event carries that margin.
 */
function finishReady({ assignments, rooms, events, inTransaction }, assignment, stay, { finishedAt, cleanMinutes }) {
  const marginMinutes = marginOf(finishedAt, stay.arrivalAt);
  return inTransaction(async (session) => {
    await assignments.stamp(assignment.assignmentId, { finishedAt, cleanMinutes, closedAt: finishedAt }, session);
    await rooms.markReady(stay.stayId, { readyAt: finishedAt, marginMinutes }, session);
    await events.record(eventOf(assignment, 'finished', finishedAt, {
      cleanMinutes, marginMinutes, arrivalAt: stay.arrivalAt,
    }), session);
  });
}

async function requireAssignment(assignments, id) {
    const assignment = await assignments.byId(PROPERTY, id);
    if (!assignment) throw new NoSuchAssignment(id);
    return assignment;
  }

/** A dirty room is given to a housekeeper; a room that already has an open assignment is refused, naming hers. */
  async function assignRoom({ assignments, rooms, events, clock, inTransaction },{ room: no, housekeeper: housekeeperId }) {
    const { stay, open, state } = await whereIs({ rooms, assignments }, no);
    const housekeeper = await rooms.housekeeper(PROPERTY, housekeeperId);
    if (!housekeeper) throw new NoSuchHousekeeper(housekeeperId);
    if (open) throw new AlreadyAssigned((await rooms.housekeeper(PROPERTY, open.housekeeperId)).name);
    mustBe(state, 'dirty');
    const assignedAt = wholeSecond(clock.now());
    const assignmentId = await assignments.nextId(PROPERTY);
    const assignment = { propertyId: PROPERTY, roomId: no, stayId: stay.stayId, assignmentId, housekeeperId, assignedAt };
    await inTransaction(async (session) => {
    await assignments.insert(assignment, session);
    await events.record(eventOf(assignment, 'assigned', assignedAt, { housekeeper: housekeeperId }), session);
    });
    log.event('assigned', assignmentId);

    return { assignmentId, room: no, assignedTo: housekeeper.name, assignedAt: iso(assignedAt) };
  }

function makeAssignmentService({ assignments, rooms, events,settings,  clock, inTransaction }) {
  const repos = { rooms, assignments };
  const writers = { assignments, rooms, events, inTransaction };
  /** The housekeeper starts cleaning an assigned room. */
  async function start(id) {
    const assignment = await requireAssignment(assignments, id);
    mustBe((await whereIs(repos, assignment.roomId)).state, 'assigned');
    const startedAt = wholeSecond(clock.now());
    await stampWithEvent(writers, assignment, { startedAt }, eventOf(assignment, 'started', startedAt));
    log.event('started', id);
    return { assignmentId: id, startedAt: iso(startedAt) };
  }

    /**
   * The clean is done: its duration (whole minutes, by the clock) is stored once, never recomputed. A room whose type
   * is not in INSPECTION_REQUIRED_FOR is ready at once; any other waits for inspection.
   */
  async function finish(id) {
    const assignment = await requireAssignment(assignments, id);
    const { room, stay, state } = await whereIs(repos, assignment.roomId);
    mustBe(state, 'cleaning');
    const finishedAt = wholeSecond(clock.now());
    const cleanMinutes = Math.floor((finishedAt.getTime() - assignment.startedAt.getTime()) / 60000);
    if (settings.inspectionRequiredFor.includes(room.type)) {
      await stampWithEvent(writers, assignment, { finishedAt, cleanMinutes },
      eventOf(assignment, 'finished', finishedAt, { cleanMinutes }));
    } else {
      await finishReady(writers, assignment, stay, { finishedAt, cleanMinutes });
    }
    log.event('finished', id);

    return { assignmentId: id, finishedAt: iso(finishedAt), cleanMinutes };
  }

  /**The live values of the settings that steer the sequence (read-only).*/
  function currentSettings() {
    return { inspectionRequiredFor: settings.inspectionRequiredFor, stallAfterMinutes: settings.stallAfterMinutes };
  }
  
  return {
    assign: (body) => assignRoom({ assignments, rooms, events, clock, inTransaction }, body), start, finish, currentSettings,
  };
}

module.exports = { makeAssignmentService };