// Uso: node target8.mjs <cartella progetto>  -> crea image-targets/target.json (+ immagini) con crop 3:4 verticale centrato
import path from 'path'
import fs from 'fs'
import {createRequire} from 'module'
const sharp = createRequire('/home/claude/e8/cli/package/src/apply.js')('sharp')
import {applyCrop} from '/home/claude/e8/cli/package/src/apply.js'
import {getDefaultCrop} from '/home/claude/e8/cli/package/src/crop.js'
const dir = process.argv[2]
const P = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8'))
const img = sharp(path.join(dir, P.target.file))
const meta = await img.metadata()
const crop = getDefaultCrop(meta, false)
await applyCrop(img, {type: 'PLANAR', geometry: crop}, path.join(dir, 'image-targets'), 'target', true)
console.log('ok', meta.width, meta.height, crop)
