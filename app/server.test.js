const test = require('node:test');
const assert = require('node:assert');
const server = require('./server');

test('health, metrics and 404', async (t) => {
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  const health = await fetch(`${base}/health`);
  assert.strictEqual(health.status, 200);
  assert.deepStrictEqual(await health.json(), { status: 'ok' });

  assert.strictEqual((await fetch(`${base}/missing`)).status, 404);

  const metrics = await (await fetch(`${base}/metrics`)).text();
  assert.match(metrics, /http_requests_total\{path="\/health",status="200"\} 1/);
  assert.match(metrics, /path="other",status="404"/);
});
