'use strict';
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const { connect, disconnect } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');
const { loadSettings } = require('../src/settings');

/** A fixed clock: every test runs at the same moment (the morning the guest in 214 leaves).*/
const clock = { now: () => new Date('2026-09-28T10:40:00Z') };

/**
 * An in-memory MongoDB for one test file. Transactions need a replica set, so it is a one-member replica set.
 * start() connects and seeds; api() is Supertest on a fresh app (given settings override the loaded ones); reset()
 * empties every collection and seeds again, for a fresh board; stop() closes everything.
 */
function testDatabase(name) {
  let mongo;
  const settings = loadSettings();
  return {
    settings,
    async start() {
      mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
      await connect(mongo.getUri(name));
      await seed({ settings, clock });
    },
    api: (overrides = {}) => request(createApp({ settings: { ...settings, ...overrides }, clock })),
    async reset() {
      const collections = await mongoose.connection.db.collections();
      await Promise.all(collections.map((c) => c.deleteMany({})));
      await seed({ settings, clock });
    },
    async stop() {
      await disconnect();
      await mongo.stop();
    },
  };
}

module.exports = { clock, testDatabase };
