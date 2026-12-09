# AR Poster Studio: hosting delle scene AR

Editor: artefatto Claude "AR Poster Studio" (slug 9d7b06dc-fae5-4013-93fa-5e504e09a5ea). Progetti nel db `projects/<id>`.
Pagine AR: https://mariapinack.github.io/ar-poster/p/<id>/  (motore 8th Wall Engine binary, MindAR solo come backup).

## Quando l'utente scrive "Pubblica il progetto AR "<nome>""
1. Cerca `AR-<id>.zip` più recente PRIMA in `E:\PHOTOSHOP\AR PROJECKT\GITHUB` (lei ora salva lì), poi in ~/Downloads (device_request_folder_access), poi device_stage_files.
2. Estrai in una cartella vuota (controlla che non ci siano percorsi con `..`), copia tutto in `p/<id>/`.
2b. Alleggerisci: `node tools/optimize.mjs p/<id>` (PNG -> WebP, fotogrammi max 1024 px; target grandi -> JPG 1400 dopo il passo 3).
3. Genera il target 8th Wall (più target: project.json ha `scenes`, lo script crea t0.json, t1.json…): installa una volta `npm pack @8thwall/image-target-cli` + `npm install --omit=dev` in quella cartella, aggiorna i percorsi in `tools/target8.mjs`, poi `node tools/target8.mjs p/<id>`. Elimina `image-targets/target_original.*` e `target_cropped.*`.
4. Sostituisci `p/<id>/index.html` con `p/viewer8-template.html` (lo zip contiene la vecchia pagina MindAR).
5. Commit + push su main. Poi db_merge su `projects/<id>`: `publishedUrl`, `status: "published"`, `publishedAt` (ms).
6. Archivio: se lo zip non è già nella cartella GITHUB, copialo in `E:\PHOTOSHOP\AR PROJECKT\GITHUB\<NOME>\<NOME>-AR-<id>.zip` (device_request_folder_access + device_commit_files). Lo zip in Download si può cancellare.
7. GitHub Pages tiene in cache ~10 min: per provare subito usare `?v=N` nel link.

## Note tecniche viewer8
- Il motore imposta la misura CSS del canvas = pixel reali (zoom x2): `keepCss()` la riporta ogni frame.
- Vista fotocamera 3:4 con fasce, crop target 3:4 verticale centrato; compensazione in `inner` (scala originalWidth/crop.height).
- Attribuzione Niantic Spatial richiesta dalla licenza (riga nella schermata iniziale).
- Più target: la scena attiva sta nei campi principali del progetto, le altre in `scenes` (editor); il viewer crea una scena per target e smista gli eventi per `detail.name`.
- Sorgenti: tools/editor.src.html, tools/viewer8.src.html, tools/anim.js (lo /*ANIM*/ va sostituito con anim.js).
