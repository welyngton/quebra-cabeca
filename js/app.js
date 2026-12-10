'use strict';

(() => {
  // ================= Configuração =================
  const PIECE_OPTIONS = [9, 16, 25, 36, 49, 64, 81, 100];
  // Menor lado de peça (em px CSS) que ainda é confortável de arrastar com o dedo.
  const MIN_PIECE_PX = 30;
  const BACKGROUNDS = [
    { id: 'madeira', label: 'Madeira' },
    { id: 'verde', label: 'Camurça verde' },
    { id: 'preto', label: 'Camurça preta' },
    { id: 'branco', label: 'Camurça branca' },
  ];
  const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/';
  const CATALOG = window.CATALOG || [];

  // ================= Utilidades =================
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem('qc.' + k); return v == null ? d : JSON.parse(v); } catch { return d; }
    },
    set(k, v) { try { localStorage.setItem('qc.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } },
  };
  const fmtTime = (ms) => {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`;
  };
  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ================= Imagens =================
  const enc = (f) => encodeURIComponent(f);
  const thumbUrl = (it, w) => `${COMMONS}thumb/${it.path}/${enc(it.file)}/${w}px-${enc(it.file)}`;
  const filePathUrl = (it, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${enc(it.file)}?width=${w}`;
  const pageUrl = (it) => `https://commons.wikimedia.org/wiki/File:${enc(it.file)}`;
  const fullSources = (it) => [thumbUrl(it, 1280), thumbUrl(it, 960), filePathUrl(it, 1280), `${COMMONS}${it.path}/${enc(it.file)}`];

  // Carrega a primeira fonte que funcionar. Não usamos crossOrigin: só desenhamos
  // a imagem no canvas, nunca lemos os pixels de volta.
  function loadImage(srcs) {
    return new Promise((resolve, reject) => {
      let i = 0;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => {
        i++;
        if (i < srcs.length) img.src = srcs[i];
        else reject(new Error('Falha ao carregar imagem'));
      };
      img.src = srcs[0];
    });
  }

  // ================= Estado do menu =================
  const settings = {
    pieces: store.get('pieces', 16),
    bg: store.get('bg', 'madeira'),
    ghost: store.get('ghost', true),
    imageId: store.get('imageId', CATALOG[0] && CATALOG[0].id),
  };
  if (!PIECE_OPTIONS.includes(settings.pieces)) settings.pieces = 16;
  let upload = null; // { url, name, aspect }

  function selectedItem() {
    if (settings.imageId === 'upload' && upload) return { upload: true, titulo: upload.name, aspect: upload.aspect };
    return CATALOG.find((c) => c.id === settings.imageId) || CATALOG[0];
  }

  function applyBackground(id) {
    settings.bg = id;
    store.set('bg', id);
    document.body.className = document.body.className.replace(/\bbg-\S+/g, '').trim() + ' bg-' + id;
    const themeColors = { madeira: '#5b3a1e', verde: '#173f29', preto: '#111113', branco: '#d9d4c8' };
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = themeColors[id] || '#5b3a1e';
    document.querySelectorAll('.swatch').forEach((s) => {
      const on = s.dataset.bg === id;
      s.classList.toggle('selected', on);
      s.setAttribute('aria-checked', on);
    });
  }

  function buildSwatches(container) {
    BACKGROUNDS.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.type = 'button';
      btn.dataset.bg = b.id;
      btn.setAttribute('role', 'radio');
      btn.innerHTML = `<span class="sample ${b.id}"></span><span>${b.label}</span>`;
      btn.addEventListener('click', () => applyBackground(b.id));
      container.appendChild(btn);
    });
  }

  function buildGallery() {
    const g = $('#gallery');
    CATALOG.forEach((it) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.dataset.id = it.id;
      card.title = `${it.titulo} — ${it.autor}`;
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = it.titulo;
      img.src = thumbUrl(it, 330);
      img.onerror = () => { img.onerror = null; img.src = filePathUrl(it, 330); };
      const th = document.createElement('div');
      th.className = 'thumb';
      th.appendChild(img);
      const tx = document.createElement('div');
      tx.className = 'card-text';
      tx.innerHTML = `<strong></strong><small></small>`;
      tx.querySelector('strong').textContent = it.titulo;
      tx.querySelector('small').textContent = `${it.autor}, ${it.ano}`;
      card.append(th, tx);
      card.addEventListener('click', () => selectImage(it.id));
      g.appendChild(card);
    });
  }

  function selectImage(id) {
    settings.imageId = id;
    if (id !== 'upload') store.set('imageId', id);
    document.querySelectorAll('.card').forEach((c) => {
      c.classList.toggle('selected', (c.dataset.id || (c.id === 'uploadCard' ? 'upload' : '')) === id);
    });
    updatePieceOptions();
  }

  // ================= Grade e limites de tamanho =================
  // Escolhe colunas x linhas com ~n peças e peças o mais quadradas possível.
  function chooseGrid(n, aspect) {
    const side = Math.round(Math.sqrt(n));
    let best = null;
    for (let c = 2; c <= 16; c++) {
      for (let r = 2; r <= 16; r++) {
        const s = 3 * Math.abs(Math.log((c * r) / n)) + Math.abs(Math.log((aspect * r) / c));
        if (!best || s < best.s) best = { cols: c, rows: r, s };
      }
    }
    // Para 3x3 (9) garantimos sempre o quadrado clássico.
    if (n === 9) return { cols: 3, rows: 3 };
    if (Math.abs(Math.log(aspect)) < 0.12) return { cols: side, rows: side };
    return best;
  }

  // Calcula a geometria da mesa, do tabuleiro e da bandeja para uma área W x H.
  function geometry(W, H, aspect, cols, rows) {
    const land = W > H;
    let tw, th, traySize;
    if (land) {
      traySize = Math.round(clamp(W * 0.26, 130, 340));
      tw = W - traySize; th = H;
    } else {
      traySize = Math.round(clamp(H * 0.25, 104, 250));
      tw = W; th = H - traySize;
    }
    const m = 10;
    const aw = tw - 2 * m, ah = th - 2 * m;
    let bw = aw, bh = aw / aspect;
    if (bh > ah) { bh = ah; bw = ah * aspect; }
    bw = Math.floor(bw); bh = Math.floor(bh);
    // Sobrou espaço na mesa? Metade vai para a bandeja (menos rolagem de peças).
    const spare = Math.floor(((land ? aw - bw : ah - bh)) / 2);
    const trayMax = Math.round((land ? W : H) * 0.5);
    const grow = clamp(Math.min(spare, trayMax - traySize), 0, Infinity);
    if (land) tw -= grow; else th -= grow;
    traySize += grow;
    const pw = bw / cols, ph = bh / rows;
    const t = Math.min(pw, ph);
    const pad = Math.ceil(t * 0.3) + 3;
    return {
      land, tw, th, traySize, bw, bh, pw, ph, t, pad,
      bx: Math.round((tw - bw) / 2), by: Math.round((th - bh) / 2),
      snap: Math.max(14, t * 0.34),
      dpr: Math.min(window.devicePixelRatio || 1, 3),
    };
  }

  function playArea() {
    const topbar = 52;
    return { W: window.innerWidth, H: window.innerHeight - topbar };
  }

  function maxPiecesFor(aspect) {
    const { W, H } = playArea();
    let max = PIECE_OPTIONS[0];
    for (const n of PIECE_OPTIONS) {
      const { cols, rows } = chooseGrid(n, aspect);
      const g = geometry(W, H, aspect, cols, rows);
      if (Math.min(g.pw, g.ph) >= MIN_PIECE_PX) max = n;
    }
    return max;
  }

  function buildPieceOptions() {
    const box = $('#pieceOptions');
    PIECE_OPTIONS.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.n = n;
      b.setAttribute('role', 'radio');
      b.textContent = n;
      b.addEventListener('click', () => {
        settings.pieces = n;
        store.set('pieces', n);
        updatePieceOptions();
      });
      box.appendChild(b);
    });
  }

  function updatePieceOptions() {
    const it = selectedItem();
    const aspect = (it && it.aspect) || 1;
    const max = maxPiecesFor(aspect);
    document.querySelectorAll('.chip').forEach((b) => {
      const n = +b.dataset.n;
      b.disabled = n > max;
      const on = n === Math.min(settings.pieces, max);
      b.classList.toggle('selected', on);
      b.setAttribute('aria-checked', on);
    });
    const note = $('#pieceNote');
    note.textContent = max < PIECE_OPTIONS[PIECE_OPTIONS.length - 1]
      ? `Nesta tela e com esta imagem, o máximo confortável é ${max} peças. Em telas maiores (ou na horizontal) há mais opções.`
      : 'Quanto mais peças, menores elas ficam.';
  }

  // ================= Jogo =================
  const G = {
    active: false, img: null, aspect: 1, cols: 0, rows: 0, pieces: [], h: [], v: [],
    placed: 0, moves: 0, start: 0, elapsed: 0, timer: 0, done: false, z: 10, L: null, src: null,
    key: '', title: '',
  };
  const tableEl = $('#table');
  const trayEl = $('#tray');
  const boardEl = $('#board');
  const playEl = $('#play');
  const dragLayer = $('#dragLayer');
  const hitCtx = document.createElement('canvas').getContext('2d');

  // Formato clássico do encaixe, em unidades do lado menor da peça.
  // u: ao longo da aresta (0.5 = centro), v: para fora da peça.
  const TAB = [
    [[0.43, 0.0], [0.45, 0.04], [0.42, 0.09]],
    [[0.30, 0.17], [0.36, 0.27], [0.50, 0.27]],
    [[0.64, 0.27], [0.70, 0.17], [0.58, 0.09]],
    [[0.55, 0.04], [0.57, 0.0], [0.62, 0.0]],
  ];

  function edge(path, ax, ay, bx, by, s, t) {
    if (!s) { path.lineTo(bx, by); return; }
    const dx = bx - ax, dy = by - ay;
    const L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L;
    const nx = uy, ny = -ux; // normal para fora (percurso em sentido horário)
    const P = (u, v) => {
      const along = L / 2 + (u - 0.5) * t;
      return [ax + ux * along + nx * v * t * s, ay + uy * along + ny * v * t * s];
    };
    path.lineTo(...P(0.38, 0));
    for (const seg of TAB) path.bezierCurveTo(...P(...seg[0]), ...P(...seg[1]), ...P(...seg[2]));
    path.lineTo(bx, by);
  }

  function buildPath(p) {
    const { pw, ph, pad, t } = G.L;
    const x0 = pad, y0 = pad, x1 = pad + pw, y1 = pad + ph;
    const top = p.r === 0 ? 0 : -G.h[p.r - 1][p.c];
    const bottom = p.r === G.rows - 1 ? 0 : G.h[p.r][p.c];
    const left = p.c === 0 ? 0 : -G.v[p.r][p.c - 1];
    const right = p.c === G.cols - 1 ? 0 : G.v[p.r][p.c];
    const path = new Path2D();
    path.moveTo(x0, y0);
    edge(path, x0, y0, x1, y0, top, t);
    edge(path, x1, y0, x1, y1, right, t);
    edge(path, x1, y1, x0, y1, bottom, t);
    edge(path, x0, y1, x0, y0, left, t);
    path.closePath();
    return path;
  }

  function buildSource() {
    const L = G.L;
    const c = G.src || document.createElement('canvas');
    c.width = Math.round(L.bw * L.dpr);
    c.height = Math.round(L.bh * L.dpr);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(G.img, 0, 0, c.width, c.height);
    G.src = c;
  }

  function drawBoard() {
    const L = G.L;
    Object.assign(boardEl.style, { left: L.bx + 'px', top: L.by + 'px', width: L.bw + 'px', height: L.bh + 'px' });
    const gc = $('#ghost');
    gc.width = G.src.width;
    gc.height = G.src.height;
    gc.getContext('2d').drawImage(G.src, 0, 0);
    gc.classList.toggle('on', settings.ghost);
    $('#ghostBtn').classList.toggle('on', settings.ghost);
  }

  function renderPiece(p) {
    const L = G.L;
    const cw = L.pw + 2 * L.pad, ch = L.ph + 2 * L.pad;
    const cv = p.el;
    cv.width = Math.ceil(cw * L.dpr);
    cv.height = Math.ceil(ch * L.dpr);
    cv.style.width = cw + 'px';
    cv.style.height = ch + 'px';
    p.path = buildPath(p);
    const ctx = cv.getContext('2d');
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    if (p.state !== 'placed') {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#000';
      ctx.fill(p.path);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(p.path);
    ctx.drawImage(G.src, L.pad - p.c * L.pw, L.pad - p.r * L.ph, L.bw, L.bh);
    // Relevo: luz em cima/esquerda, sombra embaixo/direita.
    const lw = Math.max(1, L.t / 40);
    ctx.lineWidth = lw * 2;
    ctx.translate(lw, lw);
    ctx.strokeStyle = p.state === 'placed' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.38)';
    ctx.stroke(p.path);
    ctx.translate(-2 * lw, -2 * lw);
    ctx.strokeStyle = p.state === 'placed' ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.42)';
    ctx.stroke(p.path);
    ctx.restore();
  }

  function positionPiece(p) {
    const L = G.L;
    const s = p.el.style;
    if (p.state === 'placed') {
      s.left = (L.bx + p.c * L.pw - L.pad) + 'px';
      s.top = (L.by + p.r * L.ph - L.pad) + 'px';
      s.zIndex = 1;
    } else if (p.state === 'free') {
      s.left = clamp(p.fx * L.tw, -L.pad, L.tw - L.pw - L.pad) + 'px';
      s.top = clamp(p.fy * L.th, -L.pad, L.th - L.ph - L.pad) + 'px';
      s.zIndex = p.z;
    } else {
      s.left = s.top = s.zIndex = '';
    }
  }

  function configureTray() {
    const L = G.L;
    const cellW = L.pw + L.pad, cellH = L.ph + L.pad;
    trayEl.style.flexBasis = L.traySize + 'px';
    trayEl.style.setProperty('--m', (-L.pad / 2) + 'px');
    trayEl.style.padding = Math.ceil(L.pad / 2 + 4) + 'px';
    const inner = L.traySize - 2 * Math.ceil(L.pad / 2 + 4);
    if (L.land) {
      const cols = Math.max(1, Math.floor(inner / cellW));
      trayEl.style.gridTemplateColumns = `repeat(${cols}, ${cellW}px)`;
      trayEl.style.gridAutoRows = cellH + 'px';
      trayEl.style.gridTemplateRows = '';
      trayEl.style.gridAutoColumns = '';
    } else {
      const rows = Math.max(1, Math.floor(inner / cellH));
      trayEl.style.gridTemplateRows = `repeat(${rows}, ${cellH}px)`;
      trayEl.style.gridAutoColumns = cellW + 'px';
      trayEl.style.gridTemplateColumns = '';
      trayEl.style.gridAutoRows = '';
    }
  }

  function computeLayout() {
    const W = playEl.clientWidth, H = playEl.clientHeight;
    const L = geometry(W, H, G.aspect, G.cols, G.rows);
    playEl.classList.toggle('landscape', L.land);
    return L;
  }

  let lastSize = '';
  function relayout(force) {
    if (!G.active) return;
    const size = playEl.clientWidth + 'x' + playEl.clientHeight;
    if (!force && size === lastSize) return;
    lastSize = size;
    G.L = computeLayout();
    buildSource();
    drawBoard();
    configureTray();
    for (const p of G.pieces) { renderPiece(p); positionPiece(p); }
  }

  async function startGame() {
    const it = selectedItem();
    $('#loading').classList.remove('hidden');
    let img;
    try {
      img = await loadImage(it.upload ? [upload.url] : fullSources(it));
      if (img.decode) { try { await img.decode(); } catch { /* ok */ } }
    } catch {
      $('#loading').classList.add('hidden');
      toast('Não foi possível carregar a imagem. Verifique sua conexão.');
      return;
    }
    $('#loading').classList.add('hidden');

    G.img = img;
    G.aspect = img.naturalWidth / img.naturalHeight;
    G.title = it.titulo;
    G.key = (it.upload ? 'upload' : it.id);
    const max = maxPiecesFor(G.aspect);
    const n = Math.min(settings.pieces, max);
    if (n < settings.pieces) toast(`Para caber bem na tela, usei ${n} peças.`);
    const { cols, rows } = chooseGrid(n, G.aspect);
    G.cols = cols; G.rows = rows;
    G.key += `:${cols}x${rows}`;

    G.h = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => (Math.random() < 0.5 ? 1 : -1)));
    G.v = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => (Math.random() < 0.5 ? 1 : -1)));

    // Limpa o jogo anterior.
    tableEl.querySelectorAll('.piece').forEach((e) => e.remove());
    trayEl.innerHTML = '';
    dragLayer.innerHTML = '';
    boardEl.classList.remove('complete');

    G.pieces = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = document.createElement('canvas');
        el.className = 'piece';
        el.dataset.i = G.pieces.length;
        G.pieces.push({ i: G.pieces.length, c, r, el, state: 'tray', fx: 0, fy: 0, z: 0, path: null });
      }
    }
    G.placed = 0; G.moves = 0; G.done = false; G.z = 10;

    showScreen('game');
    G.active = true;
    relayout(true);
    shuffle(G.pieces.slice()).forEach((p) => trayEl.appendChild(p.el));
    trayEl.scrollLeft = 0; trayEl.scrollTop = 0;

    G.elapsed = 0;
    G.start = performance.now();
    clearInterval(G.timer);
    G.timer = setInterval(updateHud, 500);
    updateHud();
  }

  function elapsed() { return G.done ? G.elapsed : performance.now() - G.start; }

  function updateHud() {
    $('#hudCount').textContent = `${G.placed}/${G.pieces.length}`;
    $('#hudTime').textContent = fmtTime(elapsed());
  }

  function showScreen(name) {
    $('#menu').classList.toggle('hidden', name !== 'menu');
    $('#game').classList.toggle('hidden', name !== 'game');
    if (name === 'menu') {
      G.active = false;
      clearInterval(G.timer);
      updatePieceOptions();
    }
  }

  // ================= Arrastar e soltar =================
  let pending = null;
  let drag = null;

  function hitTest(p, cx, cy) {
    const r = p.el.getBoundingClientRect();
    const x = cx - r.left, y = cy - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return 0;
    return hitCtx.isPointInPath(p.path, x, y) ? 2 : 1;
  }

  function pieceAt(cx, cy) {
    let loose = null;
    for (const el of document.elementsFromPoint(cx, cy)) {
      if (!el.classList || !el.classList.contains('piece')) continue;
      const p = G.pieces[+el.dataset.i];
      if (!p || p.state === 'placed') continue;
      const h = hitTest(p, cx, cy);
      if (h === 2) return p;
      if (h === 1 && !loose) loose = p;
    }
    return loose;
  }

  // Na bandeja, o gesto decide: deslizar ao longo da bandeja rola; puxar para
  // fora (na direção da mesa) arrasta a peça. A rolagem é feita aqui mesmo
  // (touch-action: none) para o navegador não "roubar" gestos diagonais.
  let scroll = null;
  let inertia = 0;

  playEl.addEventListener('pointerdown', (e) => {
    if (!G.active || G.done || drag || pending || scroll) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimationFrame(inertia);
    const p = pieceAt(e.clientX, e.clientY);
    const inTray = trayEl.contains(e.target) || (p && p.state === 'tray');
    if (!p) {
      if (inTray) {
        e.preventDefault();
        scroll = { id: e.pointerId, last: trayPos(e), v: 0, t: performance.now() };
      }
      return;
    }
    e.preventDefault();
    pending = { p, id: e.pointerId, x0: e.clientX, y0: e.clientY };
    if (p.state !== 'tray') startDrag(e);
  });

  const trayPos = (e) => (G.L && G.L.land ? e.clientY : e.clientX);
  const trayScroll = (d) => { if (G.L.land) trayEl.scrollTop -= d; else trayEl.scrollLeft -= d; };

  window.addEventListener('pointermove', (e) => {
    if (pending && !drag && e.pointerId === pending.id) {
      const dx = e.clientX - pending.x0, dy = e.clientY - pending.y0;
      if (Math.hypot(dx, dy) > 7) {
        const along = Math.abs(G.L.land ? dy : dx), across = Math.abs(G.L.land ? dx : dy);
        if (along > across * 1.7) {
          scroll = { id: e.pointerId, last: trayPos(e), v: 0, t: performance.now() };
          pending = null;
        } else {
          startDrag(e);
        }
      }
    }
    if (scroll && e.pointerId === scroll.id) {
      e.preventDefault();
      const pos = trayPos(e), now = performance.now();
      const d = pos - scroll.last;
      trayScroll(d);
      const dt = Math.max(1, now - scroll.t);
      scroll.v = 0.8 * (d / dt) + 0.2 * scroll.v;
      scroll.last = pos; scroll.t = now;
    }
    if (drag && e.pointerId === drag.id) {
      e.preventDefault();
      moveDrag(e.clientX, e.clientY);
    }
  }, { passive: false });

  function endScroll() {
    let v = performance.now() - scroll.t > 80 ? 0 : scroll.v; // px/ms
    scroll = null;
    let last = performance.now();
    const step = (now) => {
      const dt = now - last; last = now;
      trayScroll(v * dt);
      v *= Math.pow(0.995, dt);
      if (Math.abs(v) > 0.02) inertia = requestAnimationFrame(step);
    };
    if (Math.abs(v) > 0.1) inertia = requestAnimationFrame(step);
  }

  window.addEventListener('pointerup', (e) => {
    if (drag && e.pointerId === drag.id) endDrag(e.clientX, e.clientY);
    else if (scroll && e.pointerId === scroll.id) endScroll();
    else if (pending && e.pointerId === pending.id) pending = null;
  });

  window.addEventListener('pointercancel', (e) => {
    if (drag && e.pointerId === drag.id) endDrag(drag.lastX, drag.lastY);
    else if (scroll && e.pointerId === scroll.id) scroll = null;
    else if (pending && e.pointerId === pending.id) pending = null;
  });

  // Evita que o toque na bandeja vire "segurar e copiar imagem" no iOS/Android.
  playEl.addEventListener('contextmenu', (e) => e.preventDefault());

  function startDrag(e) {
    const { p, x0, y0 } = pending;
    pending = null;
    const r = p.el.getBoundingClientRect();
    // O deslocamento é medido no ponto onde o dedo tocou, não onde o arrasto começou.
    drag = {
      p, id: e.pointerId, ox: x0 - r.left, oy: y0 - r.top,
      x: r.left, y: r.top, lastX: e.clientX, lastY: e.clientY,
    };
    p.state = 'drag';
    p.el.style.left = p.el.style.top = '';
    p.el.style.zIndex = '';
    dragLayer.appendChild(p.el);
    p.el.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`;
    moveDrag(e.clientX, e.clientY);
  }

  function moveDrag(cx, cy) {
    drag.lastX = cx; drag.lastY = cy;
    drag.x = cx - drag.ox;
    drag.y = cy - drag.oy;
    drag.p.el.style.transform = `translate3d(${drag.x}px, ${drag.y}px, 0) scale(1.04)`;
  }

  function inside(r, x, y) { return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }

  function endDrag(cx, cy) {
    // Usa a posição do próprio "soltar": o último pointermove pode ter sido agrupado.
    const { p } = drag;
    const x = cx - drag.ox, y = cy - drag.oy;
    drag = null;
    p.el.style.transform = '';
    G.moves++;
    const L = G.L;
    const tr = trayEl.getBoundingClientRect();
    const tb = tableEl.getBoundingClientRect();

    if (inside(tr, cx, cy)) { returnToTray(p, cx, cy); return; }

    const lx = x - tb.left, ly = y - tb.top;
    const tx = L.bx + p.c * L.pw - L.pad, ty = L.by + p.r * L.ph - L.pad;
    if (Math.hypot(lx - tx, ly - ty) <= L.snap) { place(p); return; }

    p.state = 'free';
    p.fx = clamp(lx, -L.pad, L.tw - L.pw - L.pad) / L.tw;
    p.fy = clamp(ly, -L.pad, L.th - L.ph - L.pad) / L.th;
    p.z = ++G.z;
    tableEl.appendChild(p.el);
    positionPiece(p);
  }

  function returnToTray(p, cx, cy) {
    p.state = 'tray';
    positionPiece(p);
    let before = null;
    for (const el of document.elementsFromPoint(cx, cy)) {
      if (el !== p.el && el.parentElement === trayEl) { before = el; break; }
    }
    trayEl.insertBefore(p.el, before);
  }

  function place(p) {
    p.state = 'placed';
    tableEl.appendChild(p.el);
    renderPiece(p);
    positionPiece(p);
    p.el.classList.add('placed', 'pop');
    setTimeout(() => p.el.classList.remove('pop'), 320);
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* ignore */ } }
    G.placed++;
    updateHud();
    if (G.placed === G.pieces.length) win();
  }

  function win() {
    G.elapsed = performance.now() - G.start;
    G.done = true;
    clearInterval(G.timer);
    updateHud();
    boardEl.classList.add('complete');
    const bests = store.get('best', {});
    const prev = bests[G.key];
    const isRecord = G.key && !G.key.startsWith('upload') && (!prev || G.elapsed < prev);
    if (isRecord) { bests[G.key] = G.elapsed; store.set('best', bests); }
    $('#winText').textContent = `Você montou “${G.title}” com ${G.pieces.length} peças em ${fmtTime(G.elapsed)} (${G.moves} movimentos).`;
    $('#winBest').textContent = isRecord && prev ? 'Novo recorde!' : (prev && !isRecord ? `Seu recorde: ${fmtTime(prev)}` : '');
    setTimeout(() => $('#winOverlay').classList.remove('hidden'), 700);
  }

  // ================= Controles =================
  function closeOverlays() { document.querySelectorAll('.overlay').forEach((o) => { if (o.id !== 'loading') o.classList.add('hidden'); }); }
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeOverlays));
  document.querySelectorAll('.overlay').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o && o.id !== 'loading') closeOverlays(); }));
  $('#previewOverlay').addEventListener('click', closeOverlays);

  $('#startBtn').addEventListener('click', startGame);
  $('#againBtn').addEventListener('click', () => { closeOverlays(); startGame(); });
  $('#otherBtn').addEventListener('click', () => { closeOverlays(); showScreen('menu'); });
  $('#backBtn').addEventListener('click', () => {
    if (G.placed > 0 && !G.done && !window.confirm('Sair e perder o progresso deste quebra-cabeça?')) return;
    showScreen('menu');
  });
  $('#ghostBtn').addEventListener('click', () => {
    settings.ghost = !settings.ghost;
    store.set('ghost', settings.ghost);
    $('#ghost').classList.toggle('on', settings.ghost);
    $('#ghostBtn').classList.toggle('on', settings.ghost);
  });
  $('#previewBtn').addEventListener('click', () => {
    $('#previewImg').src = G.img.src;
    $('#previewOverlay').classList.remove('hidden');
  });
  $('#bgBtn').addEventListener('click', () => $('#bgOverlay').classList.remove('hidden'));
  $('#creditsBtn').addEventListener('click', () => $('#creditsOverlay').classList.remove('hidden'));

  // Roda do mouse rola a bandeja horizontal no modo retrato.
  trayEl.addEventListener('wheel', (e) => {
    if (G.L && !G.L.land && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      trayEl.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });

  // Upload local (a imagem nunca sai do aparelho).
  $('#fileInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast('Escolha um arquivo de imagem.'); return; }
    if (upload) URL.revokeObjectURL(upload.url);
    const url = URL.createObjectURL(f);
    loadImage([url]).then((img) => {
      upload = { url, name: f.name.replace(/\.[^.]+$/, '') || 'Sua imagem', aspect: img.naturalWidth / img.naturalHeight };
      const th = $('#uploadThumb');
      th.style.backgroundImage = `url("${url}")`;
      th.classList.remove('upload-thumb');
      th.innerHTML = '';
      $('#uploadHint').textContent = 'Toque para trocar';
      selectImage('upload');
    }).catch(() => toast('Não consegui abrir essa imagem.'));
    e.target.value = '';
  });
  $('#uploadCard').addEventListener('click', () => { if (upload) selectImage('upload'); });

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (G.active) relayout(false);
      else updatePieceOptions();
    }, 120);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  function buildCredits() {
    const ul = $('#creditsList');
    CATALOG.forEach((it) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = pageUrl(it);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = it.titulo;
      const small = document.createElement('small');
      small.textContent = `${it.tipo} · ${it.autor}, ${it.ano} · ${it.acervo} · Domínio público`;
      li.append(a, small);
      ul.appendChild(li);
    });
  }

  // ================= Início =================
  buildSwatches($('#bgOptions'));
  buildSwatches($('#bgOptions2'));
  applyBackground(settings.bg);
  buildGallery();
  buildPieceOptions();
  buildCredits();
  selectImage(CATALOG.some((c) => c.id === settings.imageId) ? settings.imageId : CATALOG[0].id);
})();
