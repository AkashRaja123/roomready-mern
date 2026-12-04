'use strict';
const fs = require('fs');
const path = require('path');
const { testDatabase } = require('./helpers');

const db = testDatabase('rules');
beforeAll(() => db.start());
afterAll(() => db.stop());
beforeEach(() => db.reset());

/**
 * The rule table, one row per case: case, tag, setup steps, action, then the status and type with every type inspected
 * and with only Deluxe and Suite inspected. Read when the file loads, because test.each needs its rows then.
 */
const rows = fs.readFileSync(path.join(__dirname, 'rules.csv'), 'utf8').split(/\r?\n/).slice(1)
  .filter((line) => line.trim()).map((line) => line.split(','));

/** One step of a row: "checkout 214", "assign 214 HK03", "start", "finish" or "inspect HK01 pass". */
async function step(api, text, last) {
  const [verb, a, b] = text.trim().split(' ');
  if (verb === 'checkout') {
    last.room = a;
    return api().post('/checkouts').send({ room: a, at: '2026-09-28T10:00:00Z' });
  }
  if (verb === 'checkout_without_time') return api().post('/checkouts').send({ room: a });
  if (verb === 'assign') {
    const res = await api().post('/assignments').send({ room: a, housekeeper: b });
    last.assignment = res.body.assignmentId || last.assignment;
    return res;
  }
  if (verb === 'inspect') return api().post('/inspections').send({ room: last.room, inspector: a, result: b });
  return api().post(`/assignments/${last.assignment}/${verb}`);
}

/** Runs a row's setup and action on a fresh board with these settings: the action's status and problem type. */
async function outcome(settings, setup, action) {
  const api = () => db.api(settings);
  const last = {};
  for (const text of setup.split(';').filter(Boolean)) await step(api, text, last);
  const res = await step(api, action, last);
  return { status: res.status, type: res.status >= 400 ? res.body.type : '' };
}

test.each(rows)('%s (%s) with every type inspected', async (name, tag, setup, action, status, type) => {
  expect(await outcome({}, setup, action)).toEqual({ status: Number(status), type });
});

test.each(rows)('%s (%s) with only Deluxe and Suite inspected', async (name, tag, setup, action, s, t, status, type) => {
  expect(await outcome({ inspectionRequiredFor: ['Deluxe', 'Suite'] }, setup, action)).toEqual({ status: Number(status), type });
});

test('GET /settings shows the live values', async () => {
  const res = await db.api({ inspectionRequiredFor: ['Deluxe', 'Suite'] }).get('/settings');

  expect(res.body).toEqual({ inspectionRequiredFor: ['Deluxe', 'Suite'], stallAfterMinutes: 60 });
});