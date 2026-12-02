import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.xml': 'application/xml', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf' };
export function staticServer(mounts = [{ base: '/', directory: 'dist' }]) {
  return createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const mount = [...mounts].sort((a, b) => b.base.length - a.base.length).find(item => url.pathname.startsWith(item.base));
    if (!mount) { response.writeHead(404).end(); return; }
    const root = resolve(mount.directory);
    try {
      let file = resolve(root, decodeURIComponent(url.pathname.slice(mount.base.length)));
      if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) {
        if (!url.pathname.endsWith('/')) { response.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end(); return; }
        file = resolve(file, 'index.html');
      }
      response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' }); response.end(await readFile(file));
    } catch {
      response.writeHead(404, { 'Content-Type': mime['.html'] });
      try { response.end(await readFile(resolve(root, '404.html'))); } catch { response.end('Not found'); }
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 5175);
  staticServer([{ base: process.env.VITE_BASE_PATH || '/', directory: process.env.PREVIEW_DIR || 'dist' }]).listen(port, '127.0.0.1', () => console.log(`Portfolio preview: http://127.0.0.1:${port}${process.env.VITE_BASE_PATH || '/'}`));
}
