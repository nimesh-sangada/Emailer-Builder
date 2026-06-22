'use strict';

const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'emailer_builder';

let clientPromise;
let indexesPromise;

function getClientPromise() {
  if (!uri) throw new Error('MONGODB_URI is not configured.');

  if (process.env.NODE_ENV === 'development') {
    if (!global.__emailerMongoClientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 8000
      });
      global.__emailerMongoClientPromise = client.connect();
    }
    return global.__emailerMongoClientPromise;
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 8000
    });
    clientPromise = client.connect();
  }
  return clientPromise;
}

async function ensureIndexes(db) {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true }),
      db.collection('users').createIndex({ googleSub: 1 }, { unique: true, sparse: true }),
      db.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true }),
      db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('projects').createIndex({ userId: 1, updatedAt: -1 }),
      db.collection('blocks').createIndex({ userId: 1, updatedAt: -1 }),
      db.collection('assets').createIndex({ userId: 1, createdAt: -1 })
    ]).catch(error => {
      indexesPromise = null;
      throw error;
    });
  }
  await indexesPromise;
}

async function getDb() {
  const client = await getClientPromise();
  const db = client.db(dbName);
  await ensureIndexes(db);
  return db;
}

module.exports = { getDb };
