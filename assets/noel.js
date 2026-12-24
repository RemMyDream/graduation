/* =========================================================
   BAN NOEL — tuyet roi, la thu go chu, cay thong, the cao,
   cau hoi cuoi. Chay sau khi app.js render xong (su kien invite:ready).
   ========================================================= */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = (root, name) => root.querySelector(`[data-f="${name}"]`);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = innerWidth, H = innerHeight;

  /* ---------- tuyet roi ca trang ---------- */
  const snow = document.querySelector('.snowfall');
  const sctx = snow.getContext('2d');
  let flakes = [];
  function sizeSnow() {
    W = innerWidth; H = innerHeight;
    [snow, fx].forEach(c => { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); });
    const n = reduce ? 30 : Math.round(Math.min(130, W / 10));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + 1,
      v: Math.random() * .5 + .35, s: Math.random() * 6.28
    }));
  }
  function drawSnow(t) {
    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = 'rgba(255,255,255,.92)';
    sctx.strokeStyle = 'rgba(120,130,150,.35)';   // vien mo de bong tuyet van thay tren giay kem
    sctx.lineWidth = .8;
    for (const f of flakes) {
      if (!reduce) { f.y += f.v; f.x += Math.sin(t / 1600 + f.s) * .3; }
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      sctx.beginPath(); sctx.arc(f.x, f.y, f.r, 0, 6.29); sctx.fill(); sctx.stroke();
    }
    requestAnimationFrame(drawSnow);
  }

  /* ---------- phao giay + tim ---------- */
  const fx = document.querySelector('.confetti');
  const fctx = fx.getContext('2d');
  const COLORS = ['#a8232a', '#e8b866', '#f6eeda', '#2f6646', '#c4323a'];
  let parts = [], running = false;
  function burst(x, y, n = 80) {
    if (reduce) n = Math.min(n, 18);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = Math.random() * 7 + 2;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, life: 1, rot: Math.random() * 6,
        c: COLORS[i % COLORS.length], heart: Math.random() < .35, s: Math.random() * 6 + 5 });
    }
    if (!running) { running = true; requestAnimationFrame(drawFx); }
  }
  function heart(c, s) {
    c.beginPath(); c.moveTo(0, s * .3);
    c.bezierCurveTo(-s, -s * .4, -s * .4, -s * 1.1, 0, -s * .45);
    c.bezierCurveTo(s * .4, -s * 1.1, s, -s * .4, 0, s * .3); c.fill();
  }
  function drawFx() {
    fctx.clearRect(0, 0, W, H);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.vy += .18; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += .1; p.life -= .012;
      fctx.save(); fctx.globalAlpha = Math.max(0, p.life); fctx.translate(p.x, p.y); fctx.rotate(p.rot);
      fctx.fillStyle = p.c;
      if (p.heart) heart(fctx, p.s); else fctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      fctx.restore();
    }
    if (parts.length) requestAnimationFrame(drawFx); else { running = false; fctx.clearRect(0, 0, W, H); }
  }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  sizeSnow();
  requestAnimationFrame(drawSnow);
  addEventListener('resize', sizeSnow);

  /* ---------- sau khi thiep render ---------- */
  document.addEventListener('invite:ready', e => {
    const { cfg } = e.detail;
    const app = document.getElementById('app');
    const on = k => !(cfg.sections && cfg.sections[k] === false);
    const sec = pick(app, 'sec-letter');
    if (sec) on('letter') && cfg.letter ? initLetter(sec, cfg) : sec.remove();
    const games = pick(app, 'sec-games');
    if (games) on('games') && cfg.games ? initGames(games, cfg.games) : games.remove();
  });

  /* ---------- la thu: go tung chu khi cuon toi ---------- */
  function initLetter(sec, cfg) {
    const L = cfg.letter;
    const paras = Array.isArray(L.paragraphs) ? L.paragraphs.map(String) : [];
    pick(sec, 'letter-label').textContent = L.label || 'Lá thư';
    pick(sec, 'letter-title').textContent = L.title || '';
    pick(sec, 'letter-sign').textContent = cfg.person.name || '';
    const body = pick(sec, 'letter-body');
    const ps = paras.map(t => { const p = document.createElement('p'); p.textContent = t; body.appendChild(p); return p; });
    if (reduce || !('IntersectionObserver' in window) || !ps.length) return;

    ps.forEach(p => { p.textContent = ''; });
    let timer = 0, started = false;
    const finish = () => { clearInterval(timer); ps.forEach((p, i) => { p.textContent = paras[i]; p.classList.remove('is-typing'); }); };
    const type = () => {
      let pi = 0, ci = 0;
      ps[0].classList.add('is-typing');
      timer = setInterval(() => {
        ps[pi].textContent = paras[pi].slice(0, ++ci);
        if (ci >= paras[pi].length) {
          ps[pi].classList.remove('is-typing');
          pi++; ci = 0;
          if (pi >= ps.length) { clearInterval(timer); return; }
          ps[pi].classList.add('is-typing');
        }
      }, 32);
    };
    sec.addEventListener('click', finish);
    new IntersectionObserver((entries, obs) => {
      if (entries.some(x => x.isIntersecting) && !started) { started = true; obs.disconnect(); setTimeout(type, 500); }
    }, { threshold: .35 }).observe(sec);
  }

  /* ---------- tro choi ---------- */
  function initGames(sec, G) {
    pick(sec, 'games-label').textContent = G.label || '';
    pick(sec, 'games-title').textContent = G.title || '';
    initTree(sec, G);
    initScratch(sec, G);
    initAsk(sec, G);
  }

  function initTree(sec, G) {
    const svg = sec.querySelector('.xtree');
    const orns = svg.querySelector('.xtree__orns');
    const NS = 'http://www.w3.org/2000/svg';
    const goal = Math.max(1, Number(G.tree_goal) || 12);
    const COLS = ['#a8232a', '#e8b866', '#f6eeda', '#c4323a', '#6aa3c9'];
    const count = pick(sec, 'tree-count'), bar = pick(sec, 'tree-bar'), msg = pick(sec, 'tree-msg');
    pick(sec, 'tree-title').textContent = G.tree_title || '';
    let n = 0;

    // day den chay cheo qua ba tang la
    const bulbs = svg.querySelector('.xtree__bulbs');
    [[92, 150, 208], [66, 230, 234], [42, 318, 258]].forEach(([x1, y, x2]) => {
      for (let x = x1; x <= x2; x += 18) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', x); c.setAttribute('cy', y + Math.sin((x - x1) / (x2 - x1) * Math.PI) * 7);
        c.setAttribute('r', 3.4); c.setAttribute('class', 'xtree__bulb');
        c.setAttribute('fill', ['#ffe9a8', '#ff9aa8', '#bfe3ff'][(x / 18 | 0) % 3]);
        c.style.animationDelay = (Math.random() * 1.4).toFixed(2) + 's';
        bulbs.appendChild(c);
      }
    });

    const paint = () => { count.textContent = `${n} / ${goal}`; bar.style.width = Math.min(100, n / goal * 100) + '%'; };
    svg.addEventListener('click', ev => {
      if (!ev.target.classList.contains('xtree__leaf') || n >= goal) return;
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'xtree__orn');
      g.innerHTML =
        `<line x1="${p.x}" y1="${p.y - 15}" x2="${p.x}" y2="${p.y - 9}" stroke="#2b2723" stroke-width="1.6"/>` +
        `<circle cx="${p.x}" cy="${p.y}" r="9.5" fill="${COLS[n % COLS.length]}" stroke="#2b2723" stroke-width="1.6"/>` +
        `<circle cx="${p.x - 3}" cy="${p.y - 3}" r="2.4" fill="#fff" opacity=".75"/>`;
      orns.appendChild(g);
      n++; paint();
      if (n === goal) {
        svg.classList.add('is-lit');
        msg.textContent = G.tree_reward || ''; msg.hidden = !G.tree_reward;
        const [x, y] = mid(svg.querySelector('.xtree__star')); burst(x, y, 100);
      }
    });
    pick(sec, 'tree-reset').addEventListener('click', () => {
      orns.replaceChildren(); n = 0; svg.classList.remove('is-lit'); msg.hidden = true; paint();
    });
    paint();
  }

  function initScratch(sec, G) {
    pick(sec, 'scratch-title').textContent = G.scratch_title || '';
    pick(sec, 'scratch-hint').textContent = G.scratch_hint || '';
    pick(sec, 'prize').textContent = G.prize || '';
    pick(sec, 'prize-note').textContent = G.prize_note || '';
    const cv = sec.querySelector('.scratch__cover'), c = cv.getContext('2d');
    let done = false, drawing = false, moves = 0, lastW = 0;

    const cover = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width || r.width === lastW) return;       // dien thoai: thanh dia chi an/hien khong ve lai
      lastW = r.width;
      cv.width = r.width * dpr; cv.height = r.height * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (done) { c.clearRect(0, 0, r.width, r.height); return; }
      const g = c.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, '#b58a3e'); g.addColorStop(.5, '#f1d79a'); g.addColorStop(1, '#a87a30');
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = g; c.fillRect(0, 0, r.width, r.height);
      // hoa van tuyet nho tren lop phu
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(Math.random() * r.width, Math.random() * r.height, Math.random() * 2 + 1, 0, 6.29); c.fill(); }
      c.fillStyle = 'rgba(90,60,15,.75)';
      c.font = "600 20px 'Be Vietnam Pro', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('Cào ở đây ✦', r.width / 2, r.height / 2);
    };
    const check = () => {
      if (done) return;
      const d = c.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, tot = 0;
      for (let i = 3; i < d.length; i += 160) { tot++; if (d[i] < 20) clear++; }
      if (clear / tot > .5) {
        done = true; c.clearRect(0, 0, cv.width, cv.height); cv.style.cursor = 'default';
        const [x, y] = mid(cv); burst(x, y, 120);
      }
    };
    const at = e => {
      const r = cv.getBoundingClientRect();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, 6.29); c.fill();
      if (++moves % 12 === 0) check();
    };
    cv.addEventListener('pointerdown', e => { if (done) return; drawing = true; cv.setPointerCapture(e.pointerId); at(e); });
    cv.addEventListener('pointermove', e => { if (drawing && !done) at(e); });
    cv.addEventListener('pointerup', () => { drawing = false; check(); });
    cover();
    addEventListener('resize', cover);
    if ('ResizeObserver' in window) new ResizeObserver(cover).observe(cv);
  }

  function initAsk(sec, G) {
    const yes = pick(sec, 'ask-yes'), no = pick(sec, 'ask-no'), end = pick(sec, 'ask-end');
    const arena = sec.querySelector('.ask__arena');
    pick(sec, 'ask-q').textContent = G.question || '';
    yes.textContent = G.yes || 'Có';
    no.textContent = G.no || 'Không';
    const LINES = [G.no || 'Không', 'Chắc chưa?', 'Nghĩ lại đi', 'Bấm nhầm hả?', 'Hết đường rồi', 'Không có nút này đâu'];
    let dodge = 0;
    const run = e => {
      if (e) e.preventDefault();
      dodge++;
      no.textContent = LINES[Math.min(dodge, LINES.length - 1)];
      const a = arena.getBoundingClientRect(), b = no.getBoundingClientRect();
      const mx = (b.width / 2 + 8) / a.width * 100, my = (b.height / 2 + 8) / a.height * 100;
      let x, y, k = 0;
      do { x = mx + Math.random() * (100 - 2 * mx); y = my + Math.random() * (100 - 2 * my); k++; }
      while (k < 24 && Math.abs(x - 32) < 20 && Math.abs(y - 50) < 30);   // khong nhay de len nut "Co"
      no.style.left = x + '%'; no.style.top = y + '%';
      yes.style.setProperty('--s', Math.min(1 + dodge * .12, 1.8));
    };
    no.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') run(); });
    no.addEventListener('click', run);
    no.addEventListener('touchstart', run, { passive: false });
    yes.addEventListener('click', () => {
      arena.hidden = true;
      end.textContent = G.ending || ''; end.hidden = false;
      let k = 0;
      const iv = setInterval(() => { burst(Math.random() * W, Math.random() * H * .6, 70); if (++k > 5) clearInterval(iv); }, 300);
    });
  }
})();
