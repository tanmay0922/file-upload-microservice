// End-to-end tests for the API, with no Postgres or Redis needed:
// Sequelize runs on in-memory SQLite and BullMQ is replaced by an in-process fake.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const Module = require('node:module');

process.env.JWT_SECRET = 'test-secret';

// --- fake BullMQ: records jobs and runs the worker's processor inline
const jobs = [];
let processor;
const fakeBull = {
  Queue: class { async add(name, data) { const job = { id: String(jobs.length + 1), name, data }; jobs.push(job); return job; } },
  Worker: class { constructor(_q, fn) { processor = fn; } on() {} },
};
// --- in-memory SQLite instead of DATABASE_URL
const { Sequelize } = require('sequelize');
const sqlite = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });

const origLoad = Module._load;
Module._load = function (request, parent, ...rest) {
  if (request === 'bullmq') return fakeBull;
  if (request.endsWith('config/db.config')) return sqlite;
  return origLoad.call(this, request, parent, ...rest);
};

const request = require('supertest');
const app = require('../service');

let token;
before(async () => { await sqlite.sync(); });

test('register and login use bcrypt, not plaintext', async () => {
  const reg = await request(app).post('/auth/register').send({ email: 'a@x.io', password: 's3cret' });
  assert.equal(reg.status, 201);
  assert.ok(reg.body.token);
  const User = require('../src/files/user.model');
  const stored = await User.findOne({ where: { email: 'a@x.io' } });
  assert.notEqual(stored.password, 's3cret');
  assert.match(stored.password, /^\$2[aby]\$/);

  assert.equal((await request(app).post('/auth/register').send({ email: 'a@x.io', password: 'x' })).status, 409);
  assert.equal((await request(app).post('/auth/login').send({ email: 'a@x.io', password: 'wrong' })).status, 401);
  const login = await request(app).post('/auth/login').send({ email: 'a@x.io', password: 's3cret' });
  assert.equal(login.status, 200);
  token = login.body.token;
});

test('file routes are mounted and need a token', async () => {
  assert.equal((await request(app).get('/files')).status, 401);
  assert.equal((await request(app).post('/files/upload')).status, 401);
  assert.equal((await request(app).get('/files/1')).status, 401);
});

test('upload → queued job → worker processes it → status shows the checksum', async () => {
  const tmp = path.join(os.tmpdir(), `upload-${process.pid}.txt`);
  fs.writeFileSync(tmp, 'hello');
  const up = await request(app).post('/files/upload').set('Authorization', `Bearer ${token}`)
    .field('title', 'greeting').attach('file', tmp, { contentType: 'text/plain' });
  assert.equal(up.status, 201, up.text);
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs[0].data, { fileId: up.body.fileId });

  await processor(jobs[0]); // what the BullMQ worker does in production

  const st = await request(app).get(`/files/${up.body.fileId}`).set('Authorization', `Bearer ${token}`);
  assert.equal(st.status, 200);
  assert.equal(st.body.status, 'processed');
  assert.equal(st.body.extracted_data, '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'); // sha256("hello")

  const list = await request(app).get('/files').set('Authorization', `Bearer ${token}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].title, 'greeting');
  fs.rmSync(path.join(__dirname, '..', 'uploads'), { recursive: true, force: true });
});

test("users can't read each other's files", async () => {
  const other = await request(app).post('/auth/register').send({ email: 'b@x.io', password: 'pw' });
  const res = await request(app).get('/files/1').set('Authorization', `Bearer ${other.body.token}`);
  assert.equal(res.status, 404);
});
