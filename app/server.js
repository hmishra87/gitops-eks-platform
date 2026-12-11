const http = require('node:http');

const VERSION = process.env.APP_VERSION || 'dev';
const counts = new Map();

function handler(req, res) {
  const path = req.url.split('?')[0];
  const routes = {
    '/': () => [200, 'application/json', JSON.stringify({ app: 'gitops-demo', version: VERSION, message: 'Deployed automatically by GitOps' })],
    '/health': () => [200, 'application/json', JSON.stringify({ status: 'ok' })],
    '/metrics': () => [200, 'text/plain; version=0.0.4', metrics()],
  };
  const [status, type, body] = routes[path] ? routes[path]() : [404, 'text/plain', 'not found'];
  // Unknown paths share one label so the metric cannot grow without limit
  const key = `${routes[path] ? path : 'other'}|${status}`;
  counts.set(key, (counts.get(key) || 0) + 1);
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
}

function metrics() {
  const lines = ['# HELP http_requests_total Total HTTP requests', '# TYPE http_requests_total counter'];
  for (const [key, value] of counts) {
    const [path, status] = key.split('|');
    lines.push(`http_requests_total{path="${path}",status="${status}"} ${value}`);
  }
  return lines.join('\n') + '\n';
}

const server = http.createServer(handler);

if (require.main === module) {
  const port = process.env.PORT || 8080;
  server.listen(port, () => console.log(`listening on ${port}`));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

module.exports = server;
