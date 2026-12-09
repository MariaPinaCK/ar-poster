// Uso: node target8.mjs <cartella progetto>  -> image-targets/target.json (una scena) oppure t0.json, t1.json... (più target)
import path from 'path'
import fs from 'fs'
import {createRequire} from 'module'
const sharp = createRequire('/home/claude/e8/cli/package/src/apply.js')('sharp')
import {applyCrop} from '/home/claude/e8/cli/package/src/apply.js'
import {getDefaultCrop} from '/home/claude/e8/cli/package/src/crop.js'
const dir = process.argv[2]
const P = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8'))
const list = P.scenes && P.scenes.length ? P.scenes.map((s, i) => [s.target.file, 't' + i]) : [[P.target.file, 'target']]
for (const [file, name] of list) {
  const img = sharp(path.join(dir, file)), meta = await img.metadata(), crop = getDefaultCrop(meta, false)
  await applyCrop(img, {type: 'PLANAR', geometry: crop}, path.join(dir, 'image-targets'), name, true)
  console.log('ok', name, meta.width, meta.height)
}
