// Motore animazioni condiviso (editor + viewer). Nessuna dipendenza esterna.
const ARANIM = (() => {
  const D = Math.PI / 180;
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const EASE = {
    linear: p => p,
    smooth: p => p * p * (3 - 2 * p),
    out: p => 1 - Math.pow(1 - p, 3),
    back: p => { const c = 1.70158, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; },
    bounce: p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; },
    elastic: p => p === 0 || p === 1 ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - .75) * (2 * Math.PI / 3)) + 1
  };
  const ENTER = {
    none: 'Nessuna', popup: 'Sale dal foglio (pop-up)', rise: 'Si stacca dal foglio', slideUp: 'Scivola dal basso',
    drop: 'Cade dall’alto', fade: 'Dissolvenza', zoom: 'Zoom', spin: 'Gira ed entra'
  };
  const LOOP = { none: 'Nessuno', float: 'Fluttua', sway: 'Dondola', spin: 'Ruota su se stesso', pulse: 'Pulsa', flutter: 'Svolazza (ali)', orbit: 'Gira in tondo', swim: 'Nuota' };
  const EASES = { back: 'Rimbalzo morbido', out: 'Rallenta', smooth: 'Morbida', bounce: 'Rimbalzo', elastic: 'Elastica', linear: 'Lineare' };

  // layer: dati salvati; o: Object3D; mat: materiale (opacity); t: secondi da quando il poster è stato trovato (null = statico)
  function apply(layer, o, mat, t) {
    const p = layer.pos, r = layer.rot, s = layer.scale, a = layer.anim || {};
    let x = p[0], y = p[1], z = p[2], rx = r[0] * D, ry = r[1] * D, rz = r[2] * D, k = 1, op = layer.opacity ?? 1;
    if (t != null) {
      const dur = Math.max(.05, +a.dur || 1), del = +a.delay || 0;
      const raw = cl((t - del) / dur), e = (EASE[a.ease] || EASE.back)(raw), eo = EASE.out(raw);
      switch (a.enter || 'none') {
        case 'popup': rx = rx * e; z = z * eo; k = .4 + .6 * e; op *= cl(raw * 3); break;
        case 'rise': z = z * e; op *= cl(raw * 2.5); break;
        case 'slideUp': y = y - .6 * (1 - e); op *= eo; break;
        case 'drop': y = y + .8 * (1 - (EASE[a.ease] ? e : EASE.bounce(raw))); op *= cl(raw * 4); break;
        case 'fade': op *= eo; break;
        case 'zoom': k = e; break;
        case 'spin': rz = rz - Math.PI * 2 * (1 - eo); k = eo; break;
      }
      if (t < del && a.enter && a.enter !== 'none') op = 0;
      const sp = +a.speed || 1, am = a.amp == null ? 1 : +a.amp, lt = Math.max(0, t - del) * sp;
      const w = cl((t - del - dur * .6) / .6) * am;
      switch (a.loop || 'none') {
        case 'float': y += Math.sin(lt * 2) * .025 * w; break;
        case 'sway': rz += Math.sin(lt * 1.6) * .09 * w; break;
        case 'spin': ry += lt * 1.5 * cl((t - del - dur) / .4); break;
        case 'pulse': k *= 1 + Math.sin(lt * 3) * .05 * w; break;
        case 'flutter': rx += Math.sin(lt * 9) * .35 * w; break;
        case 'orbit': x += Math.cos(lt * 1.2) * .06 * w; y += Math.sin(lt * 1.2) * .06 * w; break;
        case 'swim': x += Math.sin(lt * .8) * .08 * w; y += Math.sin(lt * 1.6) * .02 * w; rz += Math.cos(lt * .8) * .12 * w; break;
      }
    }
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(s[0] * k || 1e-4, s[1] * k || 1e-4, s[2] * k || 1e-4);
    if (mat) { mat.opacity = op; mat.visible = op > .001; }
  }
  // Fine dell'animazione di entrata più lunga (per l'anteprima)
  const length = layers => layers.reduce((m, l) => Math.max(m, (+l.anim?.delay || 0) + (+l.anim?.dur || 1)), 0);

  // Disegna un livello di testo su canvas (stessa resa nei due ambienti)
  function textCanvas(l) {
    const T = l.text || {}, fs = 64, pad = (T.pad ?? .5) * fs, lines = String(T.value || 'Testo').split('\n');
    const font = `${T.weight || 700} ${fs}px ${T.font || 'Fredoka'}, sans-serif`;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = font;
    const lh = fs * 1.25, w = Math.max(...lines.map(s => g.measureText(s).width)) + pad * 2, h = lines.length * lh + pad * 2;
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    g.font = font; g.textBaseline = 'middle';
    if ((T.bgAlpha ?? 0) > 0) {
      g.globalAlpha = T.bgAlpha; g.fillStyle = T.bg || '#000';
      const rr = Math.min(fs * .5, h / 2); g.beginPath(); g.roundRect(0, 0, c.width, c.height, rr); g.fill(); g.globalAlpha = 1;
    }
    g.fillStyle = T.color || '#fff'; g.textAlign = T.align || 'center';
    const tx = g.textAlign === 'left' ? pad : g.textAlign === 'right' ? c.width - pad : c.width / 2;
    lines.forEach((s, i) => g.fillText(s, tx, pad + lh * (i + .5)));
    return c;
  }
  // --- animazioni a fotogrammi: fermo, loop, riproduzione in ordine o casuale, stop su un fotogramma
  const nf = l => (l.frames || l.files || [1]).length;
  function parseEx(str, n) { const s = new Set(); String(str || '').split(/[,;\s]+/).forEach(p => { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) if (i >= 1 && i <= n) s.add(i - 1); }); return s; }
  function seqInit(l) { const n = nf(l); return { mode: l.seqStart === 'still' ? 'still' : 'loop', still: Math.min(n - 1, Math.max(0, (l.seqStill || 1) - 1)), fix: -1 }; }
  function seqPlay(r, a, l, now) {
    const n = nf(l), ex = parseEx(a.exclude, n); let pool = [...Array(n).keys()].filter(i => !ex.has(i)); if (!pool.length) pool = [...Array(n).keys()];
    Object.assign(r, { mode: 'play', order: a.order || 'rand', pool, t0: now, rstep: -1, fix: -1 });
    if ((a.then || 'stop') === 'stop') {
      r.stopAt = now + (+a.sec2 || 0) * 1000;
      if (a.stopOn === 'last') r.fix = pool[pool.length - 1];
      else if (a.stopOn === 'frame') r.fix = Math.min(n - 1, Math.max(0, (+a.stopFrame || 1) - 1));
      else { let i; do i = pool[Math.floor(Math.random() * pool.length)]; while (pool.length > 1 && i === r.lastFix); r.fix = r.lastFix = i; }
    }
  }
  function seqIndex(l, r, t, now) {
    const n = nf(l), fps = l.fps || 12;
    if (r) {
      if (r.mode === 'still') return r.still;
      if (r.fix >= 0 && now >= r.stopAt) return r.fix;
      if (r.mode === 'play') {
        const st = Math.floor((now - r.t0) / 1000 * fps);
        if (r.order !== 'rand') return r.pool[st % r.pool.length];
        if (st !== r.rstep) { r.rstep = st; let i; do i = r.pool[Math.floor(Math.random() * r.pool.length)]; while (r.pool.length > 1 && i === r.rcur); r.rcur = i; }
        return r.rcur;
      }
    }
    const f = Math.floor(Math.max(0, t) * fps); return l.seqLoop !== false ? f % n : Math.min(f, n - 1);
  }
  // --- finestra nel poster: maschera bianca = poster pieno, nera = buco
  function portalMask(pt, hU, maskImg) {
    const W = 512, H = Math.max(2, Math.round(512 * hU)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    if (pt?.mode === 'mask' && maskImg) {
      const t = document.createElement('canvas'); t.width = W; t.height = H; const tg = t.getContext('2d'); tg.drawImage(maskImg, 0, 0, W, H);
      const d = tg.getImageData(0, 0, W, H), o = g.getImageData(0, 0, W, H);
      for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < 128) { o.data[i - 3] = o.data[i - 2] = o.data[i - 1] = 0; }
      g.putImageData(o, 0, 0);
    } else if (pt?.rect) {
      const r = pt.rect, px = x => (x + .5) * W, py = y => (hU / 2 - y) / hU * H, w = r.w * W, h = r.h / hU * H, rad = Math.min((r.r || 0) * W, w / 2, h / 2);
      g.fillStyle = '#000'; g.beginPath(); g.roundRect(px(r.x) - w / 2, py(r.y) - h / 2, w, h, rad); g.fill();
    }
    return c;
  }
  // --- maschere (cartelle): forma + stencil. ref = indice maschera (1..)
  function maskGeom(T, l) {
    const w = l.w, h = l.h; let g;
    if (l.shape === 'ellipse') { const s = new T.Shape(); s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2); g = new T.ShapeGeometry(s, 48); }
    else if (l.shape === 'png') g = new T.PlaneGeometry(w, h);
    else { const r = Math.min(l.r || 0, w / 2, h / 2), x = -w / 2, y = -h / 2, s = new T.Shape();
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); g = new T.ShapeGeometry(s, 12); }
    g.translate(0, h / 2, 0); return g;
  }
  function stencil(T, m, mode, ref) {
    m.stencilWrite = mode !== 'none'; m.stencilRef = ref || 0; m.stencilFuncMask = 0xff; m.stencilWriteMask = 0xff;
    m.stencilFunc = mode === 'write' ? T.AlwaysStencilFunc : T.EqualStencilFunc;
    m.stencilZPass = mode === 'write' ? T.ReplaceStencilOp : T.KeepStencilOp; m.stencilFail = m.stencilZFail = T.KeepStencilOp;
    m.needsUpdate = true;
  }
  // ordine di disegno: maschere -> contenuto mascherato -> poster/occlusore (0) -> livelli normali
  function maskPlan(layers) {
    const masks = layers.filter(l => l.type === 'mask'), ref = {}; masks.forEach((m, i) => ref[m.id] = i + 1);
    return layers.map((l, i) => l.type === 'mask' ? { mode: 'write', ref: ref[l.id], order: -2000 + i }
      : l.parent && ref[l.parent] ? { mode: 'test', ref: ref[l.parent], order: -1000 + i } : { mode: 'none', ref: 0, order: i + 1 });
  }
  return { apply, length, textCanvas, portalMask, maskGeom, stencil, maskPlan, seqInit, seqPlay, seqIndex, ENTER, LOOP, EASES };
})();
