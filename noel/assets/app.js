/* =========================================================
   Thiệp mời tốt nghiệp — đọc config.yaml + danh sách khách từ Google Sheet
   Mọi nội dung đều lấy từ config.yaml (không hard-code).
   ========================================================= */

/* ---------- 1. YAML parser (map long nhau, list, scalar) ---------- */
function stripComment(v) {
  if (/^(['"])/.test(v)) {
    const q = v.match(/^(['"])([\s\S]*?)\1/);
    if (q) return q[1] + q[2] + q[1];
  }
  // YAML: '#' mo dau comment khi o dau dong hoac sau khoang trang.
  // Truoc day chi bat '\s+#' -> key co comment ma khong co gia tri
  // (vi du "parking_bike:   # ghi chu") bi hieu nham la co gia tri,
  // lam parser bo qua ca danh sach con va moi thu phia sau.
  return v.replace(/(^|\s)#.*$/, '').trim();
}
function coerce(v) {
  if (/^"([\s\S]*)"$/.test(v) || /^'([\s\S]*)'$/.test(v)) return v.slice(1, -1);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  return v;
}
function parseYAML(text) {
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    lines.push({ indent: raw.match(/^\s*/)[0].length, text: raw.trim() });
  }
  let i = 0;
  const isItem = l => l.text === '-' || l.text.startsWith('- ');

  function parseNode(indent) {
    if (i >= lines.length) return null;
    return isItem(lines[i]) ? parseSeq(indent) : parseMap(indent);
  }
  function parseSeq(indent) {
    const arr = [];
    while (i < lines.length && lines[i].indent === indent && isItem(lines[i])) {
      const rest = lines[i].text.replace(/^-\s*/, '');
      if (rest === '') {
        i++;
        arr.push(i < lines.length && lines[i].indent > indent ? parseNode(lines[i].indent) : null);
      } else if (/^[^:]+:(\s|$)/.test(rest)) {
        // "- key: value" -> map bat dau ngay tai cot cua key
        const col = lines[i].indent + lines[i].text.indexOf(rest);
        lines[i] = { indent: col, text: rest };
        arr.push(parseMap(col));
      } else {
        i++;
        arr.push(coerce(stripComment(rest)));
      }
    }
    return arr;
  }
  function parseMap(indent) {
    const obj = {};
    while (i < lines.length && lines[i].indent === indent && !isItem(lines[i])) {
      const m = lines[i].text.match(/^([^:]+):\s*([\s\S]*)$/);
      if (!m) { i++; continue; }
      const key = m[1].trim();
      const val = stripComment(m[2]);
      i++;
      if (val === '') {
        obj[key] = (i < lines.length && lines[i].indent > indent) ? parseNode(lines[i].indent) : '';
      } else {
        obj[key] = coerce(val);
      }
    }
    return obj;
  }
  return (lines.length ? parseNode(lines[0].indent) : {}) || {};
}

/* ---------- 2. CSV parser (hỗ trợ dấu phẩy trong ngoặc kép) ---------- */
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const body = rows.filter(r => r.some(c => c.trim() !== ''));
  if (!body.length) return [];
  const head = body.shift().map(h => h.trim().toLowerCase());
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

/* ---------- 3. Tiện ích ---------- */
const $ = (sel, root = document) => root.querySelector(sel);

/* 2026 -> MMXXVI */
function roman(n) {
  const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
               [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let out = '';
  for (const [v, sym] of map) while (n >= v) { out += sym; n -= v; }
  return out;
}
const f = (root, name) => root.querySelector(`[data-f="${name}"]`);

function slugify(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function tpl(str, vars) {
  return String(str ?? '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ---------- 4. Barcode giả lập từ tên khách ---------- */
function renderBarcode(el, seed) {
  el.innerHTML = '';
  let h = hash(seed);
  for (let i = 0; i < 44; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const bar = document.createElement('i');
    bar.style.width = (1 + (h % 4)) + 'px';
    bar.style.opacity = (h >> 8) % 7 === 0 ? '0' : '1';
    el.appendChild(bar);
  }
}

/* ---------- 5. Lịch & thời gian ---------- */
function eventTimes(cfg) {
  const start = new Date(cfg.event.date);
  let end = new Date(start.getTime() + 2.5 * 3600e3);
  const m = String(cfg.event.time_range || '').match(/(\d{1,2}):(\d{2})\s*[–\-—]\s*(\d{1,2}):(\d{2})/);
  if (m) { end = new Date(start); end.setHours(+m[3], +m[4], 0, 0); }
  return { start, end };
}
function gcalLink(cfg) {
  const { start, end } = eventTimes(cfg);
  const z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${cfg.event.title} — ${cfg.person.name}`,
    dates: `${z(start)}/${z(end)}`,
    details: `${cfg.person.degree || ''}\n${[cfg.contact.phone, cfg.contact.phone_secondary, cfg.contact.email].filter(Boolean).join(' · ')}`,
    location: `${cfg.event.venue_full}, ${cfg.event.address}`
  });
  return 'https://calendar.google.com/calendar/render?' + p;
}

/* ---------- 6. Phong bì mở ra khi cuộn ---------- */
function fillEnvelope(node, cfg, guestLine) {
  const env = cfg.envelope || {};
  if (env.enabled === false) { f(node, 'intro').remove(); return; }
  const intro = f(node, 'intro');
  intro.dataset.delivery = String(env.delivery !== false);
  // chu cua doan Kiki giao thu (delivery.js doc lai tu day)
  ['flying', 'dropped', 'landed', 'after', 'replay'].forEach(k => { if (env[k]) intro.dataset['say' + k] = env[k]; });
  if (env.eyebrow && f(node, 'delivery-eyebrow')) f(node, 'delivery-eyebrow').textContent = env.eyebrow;
  if (env.stamp && f(node, 'env-stamp')) f(node, 'env-stamp').textContent = env.stamp;

  const initials = (env.seal || '').trim() ||
    (cfg.person.name || '').split(/\s+/).map(w => w[0] || '').join('').slice(-3).toUpperCase();

  f(node, 'env-kicker').textContent = cfg.invite.greeting || '';
  f(node, 'env-to').textContent = guestLine;
  f(node, 'env-meta').textContent =
    `${cfg.event.title} · ${cfg.event.date_text} · ${cfg.event.time_text}`;
  f(node, 'env-from').textContent = cfg.person.name || '';
  f(node, 'env-seal').textContent = initials;
  // chu in tren vo ve
  f(node, 'env-eyebrow').textContent = cfg.ticket.subtitle || cfg.event.title || '';
  f(node, 'env-brand').textContent = cfg.ticket.title || '';
  f(node, 'env-sub').textContent = cfg.person.school || cfg.person.degree || '';
  f(node, 'env-admit').textContent = env.sleeve_note || 'Admit one';
  f(node, 'env-serial').textContent = 'No. ' + (cfg.ticket.serial || '');
  f(node, 'intro-hint').textContent = env.hint || 'Cuộn xuống để mở thiệp';
  f(node, 'intro-hint').dataset.open = env.hint_open || 'Cuộn tiếp để xem thiệp';
}

function initEnvelope() {
  const intro = document.querySelector('.intro');
  if (!intro) return;
  const env = intro.querySelector('.env');
  const hint = intro.querySelector('.intro__hint');
  const flap = intro.querySelector('.env__flap');
  const card = intro.querySelector('.env__card');
  const seal = intro.querySelector('.env__seal');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // bấm vào gợi ý -> cuộn qua màn phong bì
  hint.addEventListener('click', () => {
    const y = intro.offsetTop + intro.offsetHeight - window.innerHeight * .1;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  });

  if (reduce) { intro.classList.add('is-static'); return; }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const span = (p, a, b) => ease(clamp((p - a) / (b - a), 0, 1));

  let ticking = false;
  const update = () => {
    ticking = false;
    if (intro.classList.contains('is-delivering')) return;
    const total = intro.offsetHeight - window.innerHeight;
    const p = clamp((window.scrollY - intro.offsetTop) / (total || 1), 0, 1);

    const open = span(p, 0, .40);          // nắp bên phải bật ra
    const slide = span(p, .34, .80);       // tấm thiệp rút sang phải
    const out = span(p, .84, 1);           // cả cụm mờ dần

    // Nap bat ve phia nguoi xem (ra ngoai man hinh). Khi tam thiep bat dau rut ra,
    // nap dung thang lai cho khoi che chu.
    flap.style.transform = `rotateY(${110 * open - 20 * slide}deg)`;
    seal.style.opacity = String(1 - span(p, 0, .16));
    card.style.transform = `translateX(${72 * slide}%)`;
    card.style.boxShadow =
      `inset 0 0 0 1px rgba(255,255,255,.5), ${-10 * slide}px ${14 * slide}px ${30 * slide}px -16px rgba(40,30,15,.6)`;
    // Vo lui sang trai cho ca cum van can giua man hinh. Man hep thi cum co lai
    // trong luc rut, khong thi tam thiep thoi ra ngoai mep man hinh.
    const narrow = window.innerWidth < 760;
    const shift = narrow ? 22 : 19;
    const shrink = narrow ? .34 : 0;
    env.style.transform = `translate(${-shift * slide}%, ${-6 * out}vh) ` +
      `scale(${(1 - shrink * slide) * (1 - .06 * out)})`;
    env.style.opacity = String(1 - .85 * out);
    env.classList.toggle('is-open', open > .5);
    hint.style.opacity = String(1 - out);
    hint.textContent = open > .9 ? hint.dataset.open : (hint.dataset.closed || hint.textContent);
  };

  hint.dataset.closed = hint.textContent;
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  addEventListener('resize', update);
  update();
  initDelivery(intro, update);
}

/* ---------- 7. Các phần cuộn xuống ---------- */
function fillSections(node, cfg) {
  const on = k => !(cfg.sections && cfg.sections[k] === false);
  const list = v => (Array.isArray(v) ? v : []);

  /* --- Chỉ đường + bản đồ nhúng --- */
  if (on('directions') && (cfg.event.map_query || cfg.event.address)) {
    f(node, 'map-title').textContent = cfg.event.venue_full || cfg.event.venue;

    // Ưu tiên bản đồ trường (HUSTMAP); bỏ trống thì quay về Google Maps nhúng.
    const campus = String(cfg.event.campus_map_url || '').trim();
    const frame = f(node, 'map-embed');
    if (campus) {
      frame.src = campus;
      frame.title = 'Bản đồ Đại học Bách Khoa Hà Nội';
      frame.closest('.map-frame').classList.add('map-frame--campus');
      // khung HUSTMAP bi cat bot hai dau nen mat dong ban quyen -> hien lai o duoi
      f(node, 'map-credit').hidden = false;
    } else {
      const q = encodeURIComponent(cfg.event.map_query || cfg.event.address);
      frame.src = `https://maps.google.com/maps?q=${q}&z=17&hl=vi&output=embed`;
    }

    // tam anh diem hen ghim o goc phai ban do
    const meet = String(cfg.event.meet_point_note || '').trim();
    if (meet) {
      const pin = f(node, 'map-pin');
      const photo = String(cfg.event.meet_point_photo || '').trim();
      if (photo) pin.querySelector('img').src = photo;
      f(node, 'map-pin-note').textContent = meet;
      pin.hidden = false;
    }

    // Các bãi gửi xe máy
    const spots = list(cfg.event.parking_bike);
    if (spots.length) {
      f(node, 'parking-label').textContent = cfg.event.parking_bike_label || 'Chỗ để xe máy';
      const ul = f(node, 'parking-list');
      spots.forEach(name => {
        const li = document.createElement('li');
        li.textContent = String(name);
        ul.appendChild(li);
      });
      f(node, 'parking-note').textContent = cfg.event.parking_note || '';
    } else {
      f(node, 'parking').remove();
    }
  } else {
    f(node, 'sec-map')?.remove();   // ban Noel khong co muc chi duong
  }

  /* --- Chương trình buổi lễ --- */
  const sched = list(cfg.schedule && cfg.schedule.items);
  if (on('schedule') && sched.length) {
    f(node, 'sched-label').textContent = (cfg.schedule.label) || 'Chương trình';
    f(node, 'sched-title').textContent = (cfg.schedule.title) || '';
    f(node, 'sched-note').textContent = (cfg.schedule.note) || '';
    // dong nho ve chuyen qua cap — in dam mau do cho khach doc luot cung thay
    const warm = String(cfg.schedule.note_warm || '').trim();
    if (warm) {
      const el = f(node, 'sched-warm');
      el.textContent = warm;
      el.hidden = false;
    }
    const ol = f(node, 'sched');
    sched.forEach(it => {
      const li = document.createElement('li');
      li.className = 'sched__row';
      li.innerHTML = '<b class="sched__time"></b><span class="sched__text"></span>';
      li.querySelector('.sched__time').textContent = it.time || '';
      li.querySelector('.sched__text').textContent = it.text || '';
      ol.appendChild(li);
    });
  } else {
    f(node, 'sec-schedule').remove();
  }

  /* --- Lưu bút --- */
  if (on('guestbook') && cfg.guestbook && cfg.guestbook.enabled !== false) {
    fillGuestbook(node, cfg);
  } else {
    f(node, 'sec-gb').remove();
  }

  /* --- Lời cảm ơn --- */
  if (on('thanks') && cfg.thanks && (cfg.thanks.text || cfg.thanks.title)) {
    f(node, 'thanks-title').textContent = cfg.thanks.title || '';
    f(node, 'thanks-text').textContent = cfg.thanks.text || '';
  } else {
    f(node, 'sec-thanks').remove();
  }
}

/* ---------- 7b. Lưu bút ---------- */
/* Kho chứa là một Google Sheet, nối qua Apps Script Web App (xem apps-script/guestbook.gs).
   Chưa dán endpoint thì lưu tạm vào localStorage để còn xem thử ở localhost. */
const GB_STORE = 'noel.dieuuoc.local';

function gbLocal(list) {
  try {
    if (list) { localStorage.setItem(GB_STORE, JSON.stringify(list.slice(0, 200))); return list; }
    return JSON.parse(localStorage.getItem(GB_STORE) || '[]');
  } catch { return []; }
}

function fillGuestbook(node, cfg) {
  const gb = cfg.guestbook || {};
  const endpoint = String(gb.endpoint || '').trim();

  f(node, 'gb-label').textContent = gb.label || 'Lưu bút';
  f(node, 'gb-title').textContent = gb.title || '';
  f(node, 'gb-intro').textContent = gb.intro || '';
  f(node, 'gb-name-label').textContent = gb.name_label || 'Tên của bạn';
  f(node, 'gb-message-label').textContent = gb.message_label || 'Lời lưu bút';
  f(node, 'gb-submit').textContent = gb.button || 'Gửi lưu bút';

  const nameBox = f(node, 'gb-name');
  const msgBox = f(node, 'gb-message');
  const form = f(node, 'gb-form');
  const status = f(node, 'gb-status');
  const submit = f(node, 'gb-submit');
  nameBox.placeholder = gb.name_placeholder || '';
  if (gb.name_default) nameBox.value = gb.name_default;
  msgBox.placeholder = gb.message_placeholder || '';

  const say = (text, kind) => {
    status.textContent = text || '';
    status.className = 'gb__status' + (kind ? ' is-' + kind : '');
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.website.value) return;                 // bẫy bot
    const message = msgBox.value.trim();
    if (!message) { msgBox.focus(); say('Viết vài chữ đã nhé.', 'bad'); return; }
    const entry = {
      name: nameBox.value.trim().slice(0, 60),
      message: message.slice(0, 1000),
      created_at: new Date().toISOString()
    };

    submit.disabled = true;
    say('Đang gửi…');
    try {
      if (endpoint) {
        const r = await fetch(endpoint, {
          method: 'POST',
          // text/plain để trình duyệt không preflight — Apps Script không trả lời OPTIONS.
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(entry)
        });
        if (!r.ok) throw new Error('http ' + r.status);
        const data = await r.json().catch(() => ({}));
        if (data.ok === false) throw new Error(data.error || 'fail');
        form.reset();
        if (gb.name_default) nameBox.value = gb.name_default;
        say(gb.thanks || 'Cảm ơn bạn!', 'good');
      } else {
        gbLocal([entry, ...gbLocal()]);
        form.reset();
        say(gb.local_note || '', 'note');
      }
    } catch {
      say('Gửi không được, bạn thử lại giúp mình nhé.', 'bad');
    } finally {
      submit.disabled = false;
    }
  });

  if (!endpoint) say(gb.local_note || '', 'note');
}

/* --- Hiện dần khi cuộn tới --- */
function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(el => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
  items.forEach(el => io.observe(el));
}

/* --- Nhac nen: mac dinh bat, nut loa de tat/bat lai --- */
function initMusic(scope, cfg) {
  const box = scope.querySelector('.music');
  if (!box) return;
  const m = cfg.music || {};
  const src = String(m.file || '').trim();
  if (!src) return;                       // bo trong `music.file` la khong co nhac

  const audio = f(box, 'music-audio');
  const btn = f(box, 'music-btn');
  const vol = Math.min(Math.max(Number(m.volume) > 0 ? Number(m.volume) : .45, 0), 1);
  let from = Math.max(Number(m.start) || 0, 0);    // bo qua doan dao dau

  // `#t=` bao truoc cho trinh duyet vao thang giay thu `from`. Dung cach nay chu
  // KHONG gan `currentTime` truoc luc co metadata: lam ca hai thi hai cai dap
  // nhau, ket qua la bai nhac quay ve chay tu dau.
  audio.src = from ? src + '#t=' + from : src;
  if (m.title) audio.title = String(m.title);
  box.hidden = false;

  // khach da tat thi lan sau vao van tat, khong tu bat lai
  const KEY = 'noel-music';
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const remember = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };

  // vao/ra bang cach keo am luong, khong bat tat dot ngot giua chung
  let fade = 0;
  const glide = (to, steps, then) => {
    clearInterval(fade);
    const step = (to - audio.volume) / steps;
    if (!step) { audio.volume = to; if (then) then(); return; }
    fade = setInterval(() => {
      const v = audio.volume + step;
      if (step > 0 ? v >= to : v <= to) {
        clearInterval(fade);
        audio.volume = to;
        if (then) then();
      } else audio.volume = Math.min(1, Math.max(0, v));
    }, 40);
  };

  // Giu im tieng cho toi khi bai nhac vao dung cho, roi moi keo am luong len —
  // co trinh duyet bo qua `#t=`, khong cho thi khach nghe mat mot doan dao dau.
  let armed = false, tries = 0;
  const inPlace = () => !from || audio.currentTime >= from - .05;
  const settle = () => {
    if (!armed) return;
    if (!inPlace() && audio.readyState >= 1 && tries++ < 3) {
      try { audio.currentTime = from; } catch (e) {}
      return;
    }
    if (inPlace() || tries >= 3) { armed = false; glide(vol, 16); }
  };
  ['loadedmetadata', 'seeked', 'canplay', 'playing'].forEach(e => audio.addEventListener(e, settle));
  // `from` lo ghi qua do dai bai thi coi nhu chay tu dau, khoi nhay toi nhay lui
  audio.addEventListener('loadedmetadata', () => {
    if (isFinite(audio.duration) && from > audio.duration - 1) from = 0;
  });
  // het bai thi quay lai dung cho do chu khong phai dau file -> khong dung `loop`
  audio.addEventListener('ended', () => {
    try { audio.currentTime = from; } catch (e) {}
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  });

  // Cai loa noi that: chi gach cheo bien mat khi tieng nhac thuc su phat ra,
  // nen luc trinh duyet con chan thi khach nhin la biet ngay chua co nhac.
  const paint = () => {
    const on = !audio.paused;
    box.classList.toggle('is-playing', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Tắt nhạc nền' : 'Bật nhạc nền');
  };
  audio.addEventListener('play', () => { box.classList.remove('is-hint'); paint(); });
  audio.addEventListener('pause', paint);
  paint();

  const play = () => {
    if (!audio.paused) return;
    audio.volume = 0;
    armed = true;
    const p = audio.play();
    if (p && p.catch) p.catch(() => { armed = false; });
    // co gi do treo giua chung thi van cho nhac len tieng, khong de im mai
    setTimeout(() => { if (armed) { armed = false; glide(vol, 16); } }, 3000);
  };
  const stop = () => { armed = false; glide(0, 8, () => audio.pause()); };

  btn.addEventListener('click', () => {
    if (audio.paused) { remember('on'); play(); }
    else { remember('off'); stop(); }
  });

  // Trinh duyet khong cho phat tieng truoc khi khach cham vao trang (chinh sach
  // autoplay) — cuon hay vuot deu khong tinh, phai la mot cu bam/cham that su.
  // Nen mac dinh bat = cho cu cham dau tien roi phat ngay luc do.
  if (saved() === 'off') return;
  box.classList.add('is-hint');
  const events = ['pointerdown', 'touchstart', 'keydown'];
  const off = () => events.forEach(e => removeEventListener(e, kick));
  function kick(e) {
    // bam dung vao nut thi de chinh no lo, khong hai ben dam nhau
    if (e.target && e.target.closest && e.target.closest('.music')) return;
    off();
    play();
  }
  events.forEach(e => addEventListener(e, kick, { passive: true }));
}

/* --- Meo bam le trang: truot xuong dung bang doan vua cuon --- */
function initCatRail(scope) {
  const rail = scope.querySelector('.catrail');
  if (!rail) return;
  const cat = rail.querySelector('.catrail__cat');
  const intro = scope.querySelector('.intro');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const PAD_TOP = 16;       // chua cho vet cao mot doan tren dinh man hinh
  const PAD_BOT = 26;       // khong de cai duoi thoc ra ngoai mep duoi
  let last = window.scrollY, ticking = false, idle = 0;
  let travel = 0, doc = 1;

  // do lai kich thuoc — chi khi doi khung hinh, khong do trong luc dang cuon
  const measure = () => {
    doc = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    travel = Math.max(window.innerHeight - cat.offsetHeight - PAD_TOP - PAD_BOT, 0);
  };

  const update = () => {
    ticking = false;
    const p = clamp(window.scrollY / doc, 0, 1);
    rail.style.setProperty('--y', (PAD_TOP + p * travel).toFixed(1) + 'px');

    // an di trong luc Kiki con dang giao thu, va luc trang chua he bi cuon
    rail.classList.toggle('is-on',
      window.scrollY > 40 && !(intro && intro.classList.contains('is-delivering')));

    if (reduce) return;
    // cuon cang manh, than meo cang bi keo dai ra
    const v = Math.abs(window.scrollY - last);
    last = window.scrollY;
    if (!v) return;
    const pull = clamp(v / 900, 0, 1);
    rail.style.setProperty('--pull', (1 + .09 * pull).toFixed(3));
    rail.style.setProperty('--squeeze', (1 - .06 * pull).toFixed(3));
    rail.classList.add('is-dragging');
    clearTimeout(idle);
    idle = setTimeout(() => {
      rail.classList.remove('is-dragging');
      rail.style.setProperty('--pull', '1');
      rail.style.setProperty('--squeeze', '1');
    }, 180);
  };

  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const remeasure = () => { measure(); update(); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', remeasure);
  cat.addEventListener('load', remeasure);
  // trang dai ra khi cac muc hien dan / ban do tai xong -> do lai chieu cao
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  remeasure();
}

/* ---------- 8. Render thiệp ---------- */
function renderInvite(cfg, guest) {
  const node = $('#tpl-invite').content.cloneNode(true);
  const vars = { name: guest.name, role: guest.role || '' };
  const guestLine = tpl(cfg.invite.line, vars).trim();

  f(node, 'greeting').textContent = cfg.invite.greeting || '';
  f(node, 'guest').textContent = guestLine;

  // Dong nho tren cung: khong lap lai ten khach (da in to ngay phia tren ve)
  // -> ghi ten buoi le + nam bang so La Ma cho hop chat thiep co.
  const year = new Date(cfg.event.date).getFullYear();
  f(node, 'admit').textContent = [
    cfg.ticket.subtitle || cfg.event.title,
    isNaN(year) ? '' : roman(year)
  ].filter(Boolean).join(' · ');
  f(node, 'person').textContent = cfg.person.name;
  f(node, 'degree').textContent = cfg.person.degree || '';
  f(node, 'title').textContent = cfg.ticket.title;
  f(node, 'k-date').textContent = cfg.ticket.label_date || 'Ngày';
  f(node, 'k-time').textContent = cfg.ticket.label_time || 'Giờ';
  f(node, 'k-venue').textContent = cfg.ticket.label_venue || 'Địa điểm';
  f(node, 'date').textContent = cfg.ticket.use_en_date ? cfg.event.date_text_en : cfg.event.date_text;
  f(node, 'time').textContent = cfg.event.time_text;
  f(node, 'venue').textContent = cfg.event.venue_full || cfg.event.venue;
  f(node, 'address').textContent = cfg.event.address;
  f(node, 'serial').textContent = `No. ${cfg.ticket.serial} · ${slugify(guest.name).slice(0, 12)}`;
  f(node, 'contact').textContent = [cfg.contact.phone, cfg.contact.phone_secondary].filter(Boolean).join('\n');
  if (cfg.ticket.show_decor === false) f(node, 'decor').remove();

  renderBarcode(f(node, 'barcode'), guest.name + cfg.ticket.serial);

  f(node, 'note').textContent = cfg.invite.note || '';
  f(node, 'd-when').textContent = `${cfg.event.weekday || ''}, ${cfg.event.date_text}`.replace(/^,\s*/, '');
  f(node, 'd-range').textContent = cfg.event.time_range || cfg.event.time_text;
  f(node, 'd-venue').textContent = cfg.event.venue_full;
  f(node, 'd-address').textContent = cfg.event.address;

  if (cfg.event.map_url) f(node, 'a-map').href = cfg.event.map_url;
  else f(node, 'a-map').remove();
  f(node, 'a-cal').href = gcalLink(cfg);

  f(node, 'closing').textContent = cfg.invite.closing || '';
  f(node, 'signed').textContent = cfg.person.name;
  f(node, 'foot-contact').textContent = [cfg.contact.phone, cfg.contact.phone_secondary, cfg.contact.email].filter(Boolean).join('\n');

  fillEnvelope(node, cfg, guestLine);
  fillSections(node, cfg);

  if (cfg.sections && cfg.sections.countdown === false) f(node, 'countdown').remove();
  else startCountdown(node, cfg);
  // ban Noel: tat duoc khung Thoi gian/Dia diem va nut Them vao lich
  if (cfg.sections && cfg.sections.details === false) node.querySelector('.details').remove();
  if (cfg.sections && cfg.sections.calendar === false) f(node, 'a-cal').remove();
  const acts = node.querySelector('.actions');
  if (acts && !acts.children.length) acts.remove();

  document.title = `${cfg.ticket.title || cfg.event.title} · ${guestLine}`;
  return node;
}

function startCountdown(scope, cfg) {
  const box = f(scope, 'countdown');
  if (cfg.event.countdown_label && f(box, 'cd-label')) f(box, 'cd-label').textContent = cfg.event.countdown_label;
  const done = f(box, 'cd-done');
  const out = { d: box.querySelector('[data-cd="d"]'), h: box.querySelector('[data-cd="h"]'), m: box.querySelector('[data-cd="m"]'), s: box.querySelector('[data-cd="s"]') };
  const target = new Date(cfg.event.countdown_to || cfg.event.date).getTime();
  const tick = () => {
    if (done && cfg.event.countdown_done && Date.now() >= target) {
      done.textContent = cfg.event.countdown_done; done.hidden = false;
    }
    let diff = Math.max(0, target - Date.now()) / 1000 | 0;
    const d = diff / 86400 | 0; diff %= 86400;
    const h = diff / 3600 | 0; diff %= 3600;
    const m = diff / 60 | 0; const s = diff % 60;
    out.d.textContent = d; out.h.textContent = String(h).padStart(2, '0');
    out.m.textContent = String(m).padStart(2, '0'); out.s.textContent = String(s).padStart(2, '0');
  };
  tick(); setInterval(tick, 1000);
}

/* ---------- 9. Render danh sách khách ---------- */
function renderList(cfg, people) {
  const node = $('#tpl-list').content.cloneNode(true);
  f(node, 'title').textContent = `${cfg.event.title} · ${cfg.person.name}`;
  const grid = f(node, 'grid');

  if (!people.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Chưa có khách mời trong Google Sheet.';
    grid.appendChild(empty);
  }

  people.forEach(p => {
    const url = new URL(location.href);
    url.search = '?to=' + slugify(p.name);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div>
        <p class="card__name"></p>
        <p class="card__role"></p>
      </div>
      <div class="card__acts">
        <a class="icon-btn" href="${url.search}">Mở</a>
        <button class="icon-btn" type="button">Copy</button>
      </div>`;
    card.querySelector('.card__name').textContent = p.name;
    card.querySelector('.card__role').textContent = p.role || '—';
    card.querySelector('button').addEventListener('click', e => {
      navigator.clipboard.writeText(url.href).then(() => {
        e.target.textContent = 'Đã copy';
        setTimeout(() => (e.target.textContent = 'Copy'), 1500);
      });
    });
    grid.appendChild(card);
  });

  document.title = `Danh sách thiệp · ${cfg.person.name}`;
  return node;
}

/* ---------- 10. Khởi động ---------- */
async function main() {
  const app = $('#app');
  let cfg, people;
  try {
    const configResponse = await fetch('config.yaml?v=' + Date.now());
    if (!configResponse.ok) throw new Error('Không đọc được config.yaml.');
    cfg = parseYAML(await configResponse.text());
    people = [];
  } catch (err) {
    return showError(app, err);
  }
  // Ban Noel: chi co mot nguoi nhan -> khong can Google Sheet
  if (cfg.people?.url) try {
    const sheetUrl = new URL(cfg.people.url);
    sheetUrl.searchParams.set('v', Date.now());
    const sheetResponse = await fetch(sheetUrl, { credentials: 'omit', cache: 'no-store' });
    if (!sheetResponse.ok) throw new Error('Không đọc được Google Sheet. Kiểm tra quyền chia sẻ của bảng tính.');
    const csv = (await sheetResponse.text()).replace(/^\uFEFF/, '');
    const columns = parseCSV(csv.split(/\r?\n/, 1)[0] + '\n__header_check__')[0];
    if (!columns || !Object.hasOwn(columns, 'name')) {
      throw new Error('Google Sheet cần có cột name ở hàng đầu tiên và được chia sẻ cho bất kỳ ai có đường liên kết.');
    }
    people = parseCSV(csv).filter(person => person.name);
  } catch (err) {
    return showError(app, err);
  }

  const q = new URLSearchParams(location.search);
  const to = q.get('to');
  let guest = null;

  if (q.get('name')) guest = { name: q.get('name'), role: q.get('role') || '' };
  else if (to) guest = people.find(p => slugify(p.name) === to) || null;
  if (!guest && cfg.recipient && cfg.recipient.name) guest = { name: cfg.recipient.name, role: cfg.recipient.role || '' };

  app.innerHTML = '';
  app.appendChild(guest ? renderInvite(cfg, guest) : renderList(cfg, people));
  initReveal();
  initEnvelope();
  initCatRail(app);
  initMusic(app, cfg);
  // noel.js gan tro choi + tuyet roi sau khi thiep da render
  document.dispatchEvent(new CustomEvent('invite:ready', { detail: { cfg, guest } }));
}

function showError(app, err) {
  app.innerHTML = '';
  const error = document.createElement('p');
  error.className = 'loading';
  error.textContent = `Không tải được dữ liệu thiệp. ${err.message} Hãy kiểm tra kết nối mạng và mở trang qua web server.`;
  app.appendChild(error);
}
main();
