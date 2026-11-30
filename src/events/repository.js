'use strict';
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  propertyId: { type: String, required: true },
  roomId: { type: String, required: true },
  stayId: { type: String, required: true },
  assignmentId: { type: String, default: null },
  kind: {
    type: String, required: true,
    enum: ['checked_out', 'assigned', 'started', 'finished', 'inspected', 'ready', 'charged', 'notified', 'swept'],
  },
  at: { type: Date, required: true },
  actorId: { type: String, required: true },
  data: { type: Object, default: {} },
}, { collection: 'events' });

/** The log is append-only: any attempt to change or remove an event is refused here, whoever makes it. */
function refuse() {
  throw new Error('events are append-only: an event is never changed or deleted');
}
const CHANGES = ['updateOne', 'updateMany', 'replaceOne', 'findOneAndUpdate', 'findOneAndReplace', 'deleteOne',
  'deleteMany', 'findOneAndDelete'];
eventSchema.pre(CHANGES, { document: false, query: true }, refuse);
eventSchema.pre(['updateOne', 'deleteOne'], { document: true, query: false }, refuse);
eventSchema.pre('save', function refuseRewrite() {
  if (!this.isNew) refuse();
});

const Event = mongoose.model('Event', eventSchema);

/** Writes the event of one change inside the transaction of that change. */
async function record(event, session) {
  await Event.create([{ assignmentId: null, data: {}, ...event }], { session });
}

/** One stay's events in a room, oldest first (same-time events in the order they were written). */
function forStay(propertyId, roomId, stayId) {
  return Event.find({ propertyId, roomId, stayId }).sort({ at: 1, _id: 1 }).lean();
}

module.exports = { record, forStay };