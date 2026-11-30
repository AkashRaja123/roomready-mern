'use strict';
const mongoose = require('mongoose');
require('../src/events/repository');
const { testDatabase } = require('./helpers');

const db = testDatabase('history');
beforeAll(() => db.start());
afterAll(() => db.stop());

test("room 214's day shows checked_out, assigned, started, finished and inspected, in order", async () => {
  await db.api().post('/checkouts').send({ room: '214', at: '2026-09-28T10:00:00Z', arrivalAt: '2026-09-28T13:00:00Z' });
  const id = (await db.api().post('/assignments').send({ room: '214', housekeeper: 'HK03' })).body.assignmentId;
  await db.api().post(`/assignments/${id}/start`);
  await db.api().post(`/assignments/${id}/finish`);
  await db.api().post('/inspections').send({ room: '214', inspector: 'HK01', result: 'pass' });

  const res = await db.api().get('/properties/harbour-view/rooms/214/history');

  expect(res.body.events.map((e) => e.kind)).toEqual(['checked_out', 'assigned', 'started', 'finished', 'inspected']);
  expect(res.body.events[4]).toMatchObject({ inspector: 'HK01', result: 'pass', marginMinutes: 140 });
});

test('an event cannot be changed or deleted', async () => {
  const Event = mongoose.model('Event');

  await expect(Event.updateOne({}, { $set: { kind: 'ready' } })).rejects.toThrow('append-only');
  await expect(Event.deleteMany({})).rejects.toThrow('append-only');
  expect(await Event.countDocuments()).toBeGreaterThan(0);
});

test('the history of room 999 is a 404 no-such-room', async () => {
  const res = await db.api().get('/properties/harbour-view/rooms/999/history');

  expect(res.status).toBe(404);
  expect(res.body.type).toBe('/errors/no-such-room');
});