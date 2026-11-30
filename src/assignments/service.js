'use strict';
const { NoSuchRoom, NoSuchHousekeeper, NoSuchAssignment, StepSkipped, AlreadyAssigned } = require('../errors');
const { stateOf, NEEDS } = require('../rooms/state');
const { wholeSecond, iso } = require('../time');

const PROPERTY = 'harbour-view';

/** Where a room is now: its current stay and its derived state. */
async function whereIs({ rooms, assignments }, no) {
  const room = await rooms.room(PROPERTY, no);
  if (!room) throw new NoSuchRoom(no);
  const stay = await rooms.currentStay(PROPERTY, no);
  const open = stay ? (await assignments.openForStays(PROPERTY, [stay.stayId])).get(stay.stayId) : null;
  return { stay, open: open || null, state: stateOf(room, stay, open || null) };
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

async function requireAssignment(assignments, id) {
    const assignment = await assignments.byId(PROPERTY, id);
    if (!assignment) throw new NoSuchAssignment(id);
    return assignment;
  }

function makeAssignmentService({ assignments, rooms, events, clock, inTransaction }) {
  const repos = { rooms, assignments };
  const writers = { assignments, events, inTransaction };
  
/** A dirty room is given to a housekeeper; a room that already has an open assignment is refused, naming hers. */
  async function assign({ room: no, housekeeper: housekeeperId }) {
    const { stay, open, state } = await whereIs(repos, no);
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
    return { assignmentId, room: no, assignedTo: housekeeper.name, assignedAt: iso(assignedAt) };
  }

  /** The housekeeper starts cleaning an assigned room. */
  async function start(id) {
    const assignment = await requireAssignment(assignments, id);
    mustBe((await whereIs(repos, assignment.roomId)).state, 'assigned');
    const startedAt = wholeSecond(clock.now());
    await stampWithEvent(writers, assignment, { startedAt }, eventOf(assignment, 'started', startedAt));
    return { assignmentId: id, startedAt: iso(startedAt) };
  }

  /** The clean is done: its duration (whole minutes, by the clock) is stored once, never recomputed. */
  async function finish(id) {
    const assignment = await requireAssignment(assignments, id);
    mustBe((await whereIs(repos, assignment.roomId)).state, 'cleaning');
    const finishedAt = wholeSecond(clock.now());
    const cleanMinutes = Math.floor((finishedAt.getTime() - assignment.startedAt.getTime()) / 60000);
    await stampWithEvent(writers, assignment, { finishedAt, cleanMinutes },
    eventOf(assignment, 'finished', finishedAt, { cleanMinutes }));
    return { assignmentId: id, finishedAt: iso(finishedAt), cleanMinutes };
  }

  return { assign, start, finish };
}

module.exports = { makeAssignmentService };