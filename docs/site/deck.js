// The card deck at the top: the app's swipe, small. Drag, buttons or arrow keys.
(() => {
  const PHOTOS = [
    ['cove', 'Turquoise cove with a small boat', 'Dec 19', 4.1],
    ['pavement', 'Pavement, by accident', 'Dec 19', 3.1],
    ['cat', 'Orange cat asleep on a sofa', 'Dec 19', 4.2],
    ['pier3', 'Blurry photo of a pier', 'Dec 17', 5.1],
    ['couscous', 'Plate of couscous', 'Dec 12', 4.2],
    ['town', 'White houses above the sea', 'Dec 9', 3.7],
    ['coffee', 'Cappuccino from above', 'Dec 4', 3.8],
  ];
  const START = 'Try it on these photos';
  const TONES = { left: '--coral', right: '--mint', up: '--amber' };
  const hero = document.getElementById('hero');
  const deck = document.getElementById('deck');
  const tally = document.getElementById('tally');
  const keys = [...document.querySelectorAll('.key')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let bin = [];
  let busy = false;
  let drag = null;
  let cards = []; // top card first

  const mb = (list) => list.reduce((s, p) => s + p[3], 0).toFixed(1) + ' MB';
  const photos = (n) => `${n} photo${n === 1 ? '' : 's'}`;
  const tint = (dir, t) => {
    if (dir) hero.style.setProperty('--tone', `var(${TONES[dir]})`);
    hero.style.setProperty('--t', t);
  };

  function cardFor([file, alt, when, size]) {
    const el = document.createElement('figure');
    el.className = 'card';
    el.innerHTML = `<img src="site/deck/${file}.webp" alt="${alt}" width="640" height="800" draggable="false">
      <span class="tag when">${when}</span><span class="tag size">${size} MB</span>
      <span class="stamp left" aria-hidden="true">Delete</span>
      <span class="stamp right" aria-hidden="true">Keep</span>
      <span class="stamp up" aria-hidden="true">Later</span>`;
    return el;
  }

  /** The two cards behind sit lower and smaller, like in the app. */
  const rest = (el, i) => {
    el.style.transform = `translateY(${i * 16}px) scale(${1 - i * 0.055})`;
  };

  function build() {
    deck.replaceChildren();
    cards = PHOTOS.slice(index, index + 3).map(cardFor);
    cards.forEach((el, i) => {
      rest(el, i);
      deck.prepend(el);
    });
    if (!cards.length) finish();
    keys.forEach((k) => (k.disabled = !cards.length));
  }

  const direction = (x, y) => (-y > Math.abs(x) ? 'up' : x < 0 ? 'left' : 'right');

  function move(x, y) {
    const el = cards[0];
    if (!el) return;
    const dir = direction(x, y);
    const t = Math.min(Math.hypot(x, Math.min(y, 0)) / 130, 1);
    el.style.transform = `translate(${x}px, ${y}px) rotate(${x / 18}deg)`;
    el.querySelectorAll('.stamp').forEach((s) => (s.style.opacity = s.classList.contains(dir) ? t : 0));
    if (cards[1]) cards[1].style.transform = `translateY(${16 - 16 * t}px) scale(${0.945 + 0.055 * t})`;
    tint(dir, t);
  }

  const animate = (el, to, ms, easing) =>
    calm
      ? Promise.resolve()
      : el.animate([{ transform: el.style.transform }, { transform: to }], { duration: ms, easing }).finished;

  function fadeTint(from) {
    if (calm) return tint(null, 0);
    const start = performance.now();
    const step = (now) => {
      if (drag) return;
      const k = Math.min((now - start) / 260, 1);
      tint(null, from * (1 - k));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function go(dir) {
    const el = cards[0];
    if (!el || busy) return;
    busy = true;
    const far = Math.max(innerWidth, 700);
    const [x, y] = { left: [-far, 40], right: [far, 40], up: [0, -far] }[dir];
    el.querySelectorAll('.stamp').forEach((s) => (s.style.opacity = s.classList.contains(dir) ? 1 : 0));
    tint(dir, 1);
    await animate(el, `translate(${x}px, ${y}px) rotate(${x / 30}deg)`, 320, 'cubic-bezier(.3,.1,.7,1)');
    const photo = PHOTOS[index++];
    if (dir === 'left') bin.push(photo);
    tally.textContent = bin.length ? `In the Bin: ${photos(bin.length)}, ${mb(bin)}` : 'Your Bin is still empty';
    build();
    fadeTint(1);
    busy = false;
  }

  function finish() {
    const box = document.createElement('div');
    box.className = 'finish';
    const again = () => {
      index = 0;
      bin = [];
      tally.textContent = START;
      build();
      deck.focus({ preventScroll: true });
    };
    const done = (title, text) => {
      box.innerHTML = `<strong>${title}</strong><p>${text}</p><button class="again">Start over</button>`;
      box.querySelector('button').onclick = again;
    };
    if (!bin.length) done('You kept them all', 'Nothing was deleted, and that is fine too.');
    else {
      box.innerHTML = `<strong>${photos(bin.length)} in the Bin</strong><p>Nothing is deleted until you say so.</p>
        <button>Delete and free ${mb(bin)}</button>`;
      box.querySelector('button').onclick = () => {
        tally.textContent = 'All clean';
        done(`${mb(bin)} freed`, 'Now picture it with a whole year of screenshots.');
        box.querySelector('button').focus({ preventScroll: true });
      };
    }
    deck.append(box);
  }

  deck.addEventListener('pointerdown', (e) => {
    if (!cards.length || busy || e.button) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now() };
    deck.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    move(drag.dx, drag.dy);
  });
  const drop = async (cancelled) => {
    if (!drag) return;
    const { dx, dy, at } = drag;
    drag = null;
    const speed = Math.hypot(dx, dy) / Math.max(performance.now() - at, 1);
    const dir = direction(dx, dy);
    const far = dir === 'up' ? -dy : Math.abs(dx);
    if (!cancelled && (far > 90 || (far > 36 && speed > 0.5))) return go(dir);
    const el = cards[0];
    fadeTint(Number(hero.style.getPropertyValue('--t')) || 0);
    el.querySelectorAll('.stamp').forEach((s) => (s.style.opacity = 0));
    await animate(el, 'none', 220, 'cubic-bezier(.2,1.4,.5,1)');
    if (drag) return;
    el.style.transform = 'none';
    if (cards[1]) rest(cards[1], 1);
  };
  deck.addEventListener('pointerup', () => drop(false));
  deck.addEventListener('pointercancel', () => drop(true));
  deck.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up' }[e.key];
    if (!dir || !cards.length) return;
    e.preventDefault();
    go(dir);
  });
  keys.forEach((k) => (k.onclick = () => go(k.dataset.go)));
  build();

  // Once, on load: the top card leans left, then right, and the page shows what each side means.
  if (!calm) {
    const start = performance.now() + 900;
    const lean = (now) => {
      if (drag || busy || index) return;
      const k = (now - start) / 1900;
      if (k >= 1) {
        move(0, 0);
        rest(cards[0], 0);
        return;
      }
      if (k > 0) move(-Math.sin(k * Math.PI * 2) * 74, 0);
      requestAnimationFrame(lean);
    };
    requestAnimationFrame(lean);
  }

  // Promo: one big button until it starts, then the browser's own controls.
  const promo = document.getElementById('promo');
  const promoPlay = document.getElementById('promo-play');
  promo.controls = false;
  promoPlay.onclick = () => {
    promo.controls = true;
    promoPlay.hidden = true;
    promo.focus({ preventScroll: true });
    void promo.play();
  };
  promo.onended = () => {
    promo.controls = false;
    promoPlay.hidden = false;
    promo.load(); // back to the first picture
  };

  // The recording plays only while it is on screen; with reduced motion it waits for the play button.
  const film = document.getElementById('film');
  if (calm) film.controls = true;
  else
    new IntersectionObserver(([e]) => (e.isIntersecting ? film.play().catch(() => {}) : film.pause()), {
      threshold: 0.35,
    }).observe(film);
})();
