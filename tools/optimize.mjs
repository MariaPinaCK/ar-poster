// Alleggerisce le immagini del pacchetto: PNG pesanti -> WebP (con trasparenza), lato max 1600 (immagini) / 1024 (fotogrammi)
import path from 'path'
import fs from 'fs'
import {createRequire} from 'module'
const sharp = createRequire('/home/claude/e8/cli/package/src/apply.js')('sharp')
const dir = process.argv[2], pj = path.join(dir, 'project.json'), P = JSON.parse(fs.readFileSync(pj, 'utf8'))
const conv = async (rel, max, k) => { // k: fattore gia' scelto (per avere tutti i fotogrammi uguali)
  const src = path.join(dir, rel), out = rel.replace(/\.(png|jpe?g|webp)$/i, '.webp')
  const img = sharp(src), m = await img.metadata(), f = k ?? Math.min(1, max / Math.max(m.width, m.height))
  await img.resize(Math.max(1, Math.round(m.width * f)), Math.max(1, Math.round(m.height * f))).webp({quality: 82, alphaQuality: 90, effort: 4}).toFile(path.join(dir, out) + '.tmp')
  if (out !== rel) fs.unlinkSync(src); fs.renameSync(path.join(dir, out) + '.tmp', path.join(dir, out)); return {out, f}
}
const scenes = P.scenes && P.scenes.length ? P.scenes : [P]
let before = 0, after = 0
const size = r => { try { return fs.statSync(path.join(dir, r)).size } catch { return 0 } }
const seen = new Map()
for (const S of scenes) for (const l of S.layers || []) {
  if (l.type === 'image' && l.file) { if (!seen.has(l.file)) { before += size(l.file); seen.set(l.file, (await conv(l.file, 1600)).out); after += size(seen.get(l.file)) } l.file = seen.get(l.file) }
  if (l.type === 'seq' && l.files) {
    if (!seen.has(l.files[0])) {
      const ms = await Promise.all(l.files.map(f => sharp(path.join(dir, f)).metadata())), mx = Math.max(...ms.map(m => Math.max(m.width, m.height))), k = Math.min(1, 1024 / mx)
      const outs = []; for (const f of l.files) { before += size(f); const r = await conv(f, 1024, k); outs.push(r.out); after += size(r.out) }
      seen.set(l.files[0], {outs, k})
    }
    const r = seen.get(l.files[0]); l.files = r.outs; if (l.px) l.px = l.px * r.k
  }
}
if (P.scenes && P.scenes.length) { P.layers = P.scenes[0].layers }
fs.writeFileSync(pj, JSON.stringify(P, null, 1))
console.log('immagini', (before / 1e6).toFixed(1), 'MB ->', (after / 1e6).toFixed(1), 'MB')
