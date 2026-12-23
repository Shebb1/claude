// Dev server for the 3D kit: serves this folder and three.js, and saves renders posted to /save/<name>.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const THREE = process.env.THREE_DIR // folder of the npm package three (0.185)
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' }
http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (q.method === 'POST' && /^\/save\/[\w.-]+$/.test(p)) {
    const b = []
    q.on('data', c => b.push(c)).on('end', () => { fs.writeFileSync(path.join(ROOT, 'out', path.basename(p)), Buffer.concat(b)); r.end('ok') })
    return
  }
  const base = p.startsWith('/three/') ? THREE : ROOT
  const f = path.normalize(path.join(base, p.startsWith('/three/') ? p.slice(6) : p === '/' ? 'index.html' : p))
  if (!f.startsWith(path.normalize(base)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end('404') }
  r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); r.setHeader('cache-control', 'no-store')
  fs.createReadStream(f).pipe(r)
}).listen(8741, '127.0.0.1')
