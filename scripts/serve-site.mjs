import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { default: worker } = await import(pathToFileURL(resolve('dist/site/worker.mjs')));
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    const response = await worker.fetch(new Request(new URL(req.url, `http://localhost:${port}`), { method: req.method }));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500);
    res.end('Unable to serve page');
  }
}).listen(port, '0.0.0.0', () => console.log(`X Streak landing page: http://localhost:${port}`));
