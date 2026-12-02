import { readFile, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import newman from 'newman';
import app from '../src/app.js';
import User from '../src/models/user-model.js';

// This runner never imports dotenv or reads the developer's Atlas connection.
process.env.JWT_SECRET = randomBytes(64).toString('hex');
process.env.JWT_EXPIRES_IN = '1h';
const mongo = await MongoMemoryServer.create();
let server;
try {
  const uri = mongo.getUri('kampus_test_postman');
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['src/seed.js'], {
      env: { ...process.env, MONGODB_URI: uri, NODE_ENV: 'test', ALLOW_SEED_RESET: 'true' },
      stdio: 'ignore',
    });
    child.on('error', () => reject(new Error('Seed could not start')));
    child.on('exit', code => code === 0 ? resolve() : reject(new Error('Seed failed')));
  });
  await mongoose.connect(uri);
  await User.init();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const collection = JSON.parse(await readFile(new URL('../requests/sprint10-local.postman_collection.json', import.meta.url), 'utf8'));
  const summary = await new Promise((resolve, reject) => {
    newman.run({ collection, envVar: [{key:'baseUrl',value:`http://127.0.0.1:${server.address().port}`}], reporters: [], silent: true }, (error, result) => {
      if (error) reject(new Error('Newman execution failed')); else resolve(result);
    });
  });
  // Whitelist counts only; never serialize the Newman summary, requests or variables.
  const safe = {
    collection: collection.info.name,
    official: false,
    requests: { total: summary.run.stats.requests.total, failed: summary.run.stats.requests.failed },
    assertions: { total: summary.run.stats.assertions.total, failed: summary.run.stats.assertions.failed },
    failureCount: summary.run.failures.length,
  };
  console.log(JSON.stringify(safe, null, 2));
  await writeFile(new URL('../requests/sprint10-summary.json', import.meta.url), JSON.stringify(safe, null, 2) + '\n');
  if (safe.failureCount) {
    console.error('Failed checks:', summary.run.failures.map(f => f.source?.name || 'request').join(', '));
    process.exitCode = 1;
  }
} catch {
  console.error('Postman/Newman verification failed. No credentials were exported.');
  process.exitCode = 1;
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
}
