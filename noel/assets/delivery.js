/* Kiki carries the real envelope, then releases it into its existing layout. */
function initDelivery(intro, updateEnvelope) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (intro.dataset.delivery === 'false' || motion.matches || !Element.prototype.animate) return;

  const stage = intro.querySelector('.intro__stage');
  const env = intro.querySelector('.env');
  const hint = intro.querySelector('.intro__hint');
  const sky = intro.querySelector('.delivery__sky');
  const courier = intro.querySelector('.delivery__courier');
  const picture = courier.querySelector('img');
  const scene = intro.querySelector('.scene');
  const trail = intro.querySelector('.delivery__trail');
  const heading = intro.querySelector('.delivery__heading');
  const title = intro.querySelector('.delivery__title');
  const control = intro.querySelector('.delivery__control');
  let animations = [];
  let running = false;
  let generation = 0;
  let watchdog;
  let sparkTimer;
  let landTimer;
  let scrollStart = 0;
  // chu tung chang lay tu config.yaml (envelope.flying/dropped/landed/after)
  const text = (k, d) => intro.dataset['say' + k] || d;

  // Doi chu o dau man hinh, co mo dan cho do giat.
  function say(text) {
    if (title.textContent === text) return;
    const current = generation;
    title.classList.add('is-swapping');
    setTimeout(() => {
      if (current !== generation) return;
      title.textContent = text;
      title.classList.remove('is-swapping');
    }, 320);
  }

  // Vi tri hien tai cua Kiki, doc tu ma tran transform cua WAAPI.
  function courierPoint() {
    const m = new DOMMatrixReadOnly(getComputedStyle(courier).transform);
    return [m.m41 + courier.offsetWidth * .16, m.m42 + courier.offsetHeight * .82];
  }

  // Rac bui sao doc theo duong bay.
  function startSparks() {
    stopSparks();
    sparkTimer = setInterval(() => {
      const [x, y] = courierPoint();
      const spark = document.createElement('span');
      spark.className = 'spark';
      const size = 8 + Math.random() * 9;
      spark.style.left = (x + (Math.random() * 26 - 13)) + 'px';
      spark.style.top = (y + (Math.random() * 20 - 10)) + 'px';
      spark.style.width = spark.style.height = size + 'px';
      spark.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
      spark.addEventListener('animationend', () => spark.remove());
      trail.appendChild(spark);
      if (trail.childElementCount > 60) trail.firstElementChild.remove();
    }, 70);
  }

  function stopSparks() {
    clearInterval(sparkTimer);
    sparkTimer = null;
    if (trail) trail.replaceChildren();
  }

  function finish() {
    const hadFocus = document.activeElement === control;
    generation++;
    clearTimeout(watchdog);
    clearTimeout(landTimer);
    stopSparks();
    running = false;
    animations.forEach(animation => animation.cancel());
    animations = [];
    intro.classList.remove('is-delivering');
    env.classList.remove('is-landing');
    sky.hidden = true;
    if (scene) scene.hidden = true;
    hint.disabled = false;
    control.textContent = intro.dataset.sayreplay || 'Xem lại Kiki giao thư';
    control.hidden = motion.matches;
    say(text('after', 'Có một bí mật nho nhỏ dành riêng cho bạn'));
    updateEnvelope();
    if (hadFocus && control.hidden) hint.focus({ preventScroll: true });
  }

  async function play() {
    if (running || motion.matches) return;
    running = true;
    const current = ++generation;
    scrollStart = window.scrollY;
    heading.hidden = false;
    control.hidden = false;
    control.textContent = 'Bỏ qua đoạn mở đầu';
    title.textContent = text('flying', 'Một tấm thiệp đang trên đường đến bạn…');
    intro.classList.add('is-delivering');
    hint.disabled = true;
    // Bound image loading too: a missing/slow asset must never hide the invitation.
    watchdog = setTimeout(finish, 12000);
    try {
      await picture.decode();
      if (current !== generation) return;
      sky.hidden = false;
      if (scene) scene.hidden = false;
      const area = stage.getBoundingClientRect();
      const target = env.getBoundingClientRect();
      const width = courier.offsetWidth;
      const height = courier.offsetHeight;
      const centerX = target.left + target.width / 2 - area.left;
      const centerY = target.top + target.height / 2 - area.top;
      // Ve nam trong cai cap cam cua Kiki: nho, va bi anh Kiki che bot phia tren.
      const pocket = Math.min(.19, 108 / target.width);
      // santa-sleigh.svg: tui qua sau lung ong o khoang 25% ngang - 40% doc, thiep nam trong tui.
      const BAG_X = .25, BAG_Y = .40;
      const releaseX = centerX - width * BAG_X;
      const releaseY = Math.max(8, centerY - height * BAG_Y - 230);
      const startX = -width - 60;
      const startY = releaseY + 45;
      // Toc do bay: chia cho 1.2 so voi ban dau (5600ms) -> bay nhanh hon 1,2 lan.
      const duration = Math.round(5600 / 1.2);
      const pose = (x, y, angle = 0) => `translate3d(${x}px,${y}px,0) rotate(${angle}deg)`;
      const parcel = (x, y, size, angle = 0) =>
        `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${size})`;
      const inBag = (x, y) => [x + width * BAG_X - centerX,
        y + height * BAG_Y + target.height * pocket / 2 - centerY];
      const [rx, ry] = inBag(releaseX, releaseY);
      env.style.transformOrigin = '50% 50%';
      // Chang bay: ve nam trong cap nen phai bam theo Kiki tung chang mot.
      const carry = [
        { o: 0,   x: startX,            y: startY + 80,    a: -10, e: 'ease-out' },
        { o: .10, x: -width * .15,      y: releaseY + 120, a: -4,  e: 'ease-in-out' },
        { o: .21, x: area.width * .16,  y: releaseY - 28,  a: 6,   e: 'ease-in-out' },
        { o: .32, x: releaseX - 150,    y: releaseY + 62,  a: -5,  e: 'ease-in-out' },
        { o: .41, x: releaseX - 30,     y: releaseY + 8,   a: 1,   e: 'ease-out' },
        { o: .50, x: releaseX,          y: releaseY,       a: 0,   e: 'ease-in' }
      ];
      const flight = courier.animate([
        ...carry.map(k => ({ transform: pose(k.x, k.y, k.a), offset: k.o, easing: k.e })),
        // tha ve xong: luon mot vong roi vut len cao
        { transform: pose(releaseX + 70, releaseY - 34, -7), offset: .60, easing: 'ease-out' },
        { transform: pose(area.width * .60, releaseY - 90, -12), offset: .72 },
        { transform: pose(area.width * .78, releaseY - 40, 4), offset: .84, easing: 'ease-in-out' },
        { transform: pose(area.width + width, releaseY - 150, -14), offset: 1 }
      ], { duration, easing: 'linear', fill: 'both' });

      // Roi tu do: ngang deu (quan tinh), doc theo t^2 (trong luc), nen cac moc
      // cach nhau moi luc mot xa. Vi the moi chang dung easing 'linear'.
      const SLIP = .555;                 // ve tuot khoi cap
      const LAND = .875;                 // cham mat dat
      const slipX = rx + 12, slipY = ry + 26;
      const fall = [];
      for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        const o = SLIP + (LAND - SLIP) * t;
        fall.push({
          transform: parcel(
            slipX * (1 - t),                       // truot ngang deu
            slipY * (1 - t * t),                   // roi nhanh dan
            pocket + (1 - pocket) * (t * t * .55 + t * .45),
            -9 + 11 * t * t),                      // lat dan cho phang lai
          offset: o,
          easing: 'linear'
        });
      }
      const letter = env.animate([
        ...carry.map(k => {
          const [ax, ay] = inBag(k.x, k.y);
          return { transform: parcel(ax, ay, pocket, k.a * .5), offset: k.o, easing: k.e };
        }),
        // ve truot ra khoi mieng cap truoc khi roi
        { transform: parcel(slipX, slipY, pocket * 1.1, -9), offset: SLIP, easing: 'ease-in' },
        ...fall,
        // cham dat: lun xuong mot nhip roi nay nhe
        { transform: parcel(0, 9, 1.03, 2.4), offset: .90, easing: 'ease-out' },
        { transform: parcel(0, -5, .995, -1.1), offset: .945, easing: 'ease-in-out' },
        { transform: parcel(0, 2, 1.005, .4), offset: .975, easing: 'ease-in-out' },
        { transform: parcel(0, 0, 1), offset: 1 }
      ], { duration, fill: 'both' });
      startSparks();
      landTimer = setTimeout(() => {
        if (current !== generation) return;
        stopSparks();
        env.classList.add('is-landing');
        say(text('landed', 'Tấm vé đã đậu xuống trước mặt bạn'));
      }, duration * LAND);
      setTimeout(() => {
        if (current === generation) say(text('dropped', 'Kiki thả tấm vé xuống rồi!'));
      }, duration * SLIP);
      animations = [flight, letter];
      await Promise.all(animations.map(animation => animation.finished));
      if (current === generation) finish();
    } catch {
      if (current === generation) finish();
    }
  }

  control.addEventListener('click', () => {
    if (running) { finish(); return; }
    window.scrollTo({ top: intro.offsetTop, behavior: 'instant' });
    updateEnvelope();
    play();
  });
  addEventListener('scroll', () => {
    if (running && Math.abs(window.scrollY - scrollStart) > 16) finish();
  }, { passive: true });
  addEventListener('resize', () => { if (running) finish(); });
  addEventListener('beforeprint', () => { if (running) finish(); });
  motion.addEventListener('change', () => {
    if (running) finish();
    control.hidden = motion.matches;
    if (motion.matches) intro.classList.add('is-static');
  });
  // Respect a restored scroll position when navigating back to the invitation.
  if (window.scrollY <= intro.offsetTop + 16) play();
}
