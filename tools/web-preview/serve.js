// Port 8091 in front of the Expo web server (8090): adds the two headers SQLite needs in a browser, and
// serves the sample photos.
const fs = require('fs');
const http = require('http');
const path = require('path');

const HEADERS = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' };

http
  .createServer((req, res) => {
    const photo = /^\/sample\/([\w-]+\.jpg)$/.exec(req.url);
    if (photo) {
      const file = path.join(__dirname, 'photos', photo[1]);
      if (!fs.existsSync(file)) return res.writeHead(404, HEADERS).end();
      res.writeHead(200, { ...HEADERS, 'Content-Type': 'image/jpeg' });
      return fs.createReadStream(file).pipe(res);
    }
    const options = { host: 'localhost', port: 8090, path: req.url, method: req.method, headers: req.headers };
    const upstream = http.request(options, (r) => {
      res.writeHead(r.statusCode, { ...r.headers, ...HEADERS });
      r.pipe(res);
    });
    upstream.on('error', () => res.writeHead(502, HEADERS).end());
    req.pipe(upstream);
  })
  .listen(8091, () => console.log('http://localhost:8091'));
