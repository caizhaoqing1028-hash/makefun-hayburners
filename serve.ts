// Serves game/ to a browser on this machine: node serve.ts, then open http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const port = Number(process.env.PORT ?? 8080);
const kinds: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  const asked = decodeURIComponent(new URL(request.url ?? '/', 'http://here').pathname);
  const file = normalize(join(root, asked.endsWith('/') ? `${asked}index.html` : asked));
  if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': kinds[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end('Nothing grows here.');
  }
}).listen(port, () => console.log(`Hayburners is at http://localhost:${port}`));
