// MyGymBro website: header line, 3D clips, GymBro's scroll story, phone menu, invite page. No tracking.
(() => {
  const head = document.querySelector('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('calm', calm);

  // Headings that arrive word by word.
  if (!calm) {
    const words = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); words.unobserve(e.target); }
    }), { threshold: 0.4 });
    document.querySelectorAll('[data-words]').forEach((h) => {
      const list = h.textContent.trim().split(/\s+/);
      h.replaceChildren(...list.flatMap((w, i) => {
        const s = document.createElement('span');
        s.className = 'w'; s.textContent = w; s.style.setProperty('--i', i);
        return i ? [' ', s] : [s];
      }));
      words.observe(h);
    });
  }

  // 3D clips: fetched when close, played once on screen, then held on the last frame.
  // If a clip can't play (data saver, low power), its still picture shows instead.
  if (!calm && !navigator.connection?.saveData) {
    const near = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const v = e.target.querySelector('video');
      v.src = v.dataset.src; v.preload = 'auto'; v.load();
      near.unobserve(e.target);
    }), { rootMargin: '120% 0px' });
    const play = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const box = e.target, v = box.querySelector('video');
      play.unobserve(box);
      const still = () => box.classList.remove('waiting');
      // a slow connection gets the still picture straight away, not a black hole
      const late = setTimeout(() => { if (!box.classList.contains('playing')) { still(); v.remove(); } }, 1000);
      v.addEventListener('playing', () => { clearTimeout(late); box.classList.add('playing'); still(); }, { once: true });
      v.play().catch(still);
    }), { threshold: 0.35 });
    document.querySelectorAll('[data-film]').forEach((f) => { f.classList.add('waiting'); near.observe(f); play.observe(f); });
    // the rest clock counts down with the ring on the plate
    document.querySelectorAll('[data-clock]').forEach((c) => {
      const v = c.parentElement.querySelector('video');
      const tick = () => {
        const left = Math.round(150 - 108 * (v.duration ? v.currentTime / v.duration : 0));
        c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (!v.ended) requestAnimationFrame(tick);
      };
      v.addEventListener('playing', tick, { once: true });
    });
  }

  // GymBro's story: the chips land, the iron goes white hot, the plan opens.
  const story = document.querySelector('[data-story]');
  if (story && !calm) {
    const chips = [...story.querySelectorAll('.chips li')];
    const part = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    let queued = false;
    const draw = () => {
      queued = false;
      const b = story.getBoundingClientRect(), room = b.height - innerHeight;
      const p = Math.max(0, Math.min(1, -b.top / room));
      story.dataset.p = p.toFixed(4);
      story.dataset.step = p < 0.1 ? 0 : p < 0.6 ? 1 : 2;
      chips.forEach((c, i) => c.style.setProperty('--a', ease(part(p, 0.12 + i * 0.12, 0.22 + i * 0.12))));
      story.style.setProperty('--flood', part(p, 0.58, 0.7));
      story.style.setProperty('--open', ease(part(p, 0.64, 0.84)));
      story.classList.toggle('lit', p > 0.64);
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    draw();
  }

  // Friend and plan links (mygymbroapp.co/add/@name, /plan/MGB-XXXXXX) open the app
  // when it's installed. Without it they land on the 404 page: show an invite instead.
  const invite = document.getElementById('invite');
  const m = location.pathname.match(/^\/(add|plan)\/@?([A-Za-z0-9._-]{3,20})\/?$/);
  const copy = invite && m && (m[1] === 'add'
    ? { eyebrow: 'Friend invite', title: `@${m[2].toLowerCase()} wants to train with you`,
        lede: `Get MyGymBro, then open this link again on your iPhone to send @${m[2].toLowerCase()} a friend request. You'll be on each other's weekly boards.` }
    : { eyebrow: 'Plan code', title: `A plan for you: ${m[2].toUpperCase()}`,
        lede: `Get MyGymBro, then open this link again on your iPhone, or go to Plan, then Enter a code, and type ${m[2].toUpperCase()}.` });
  const copyEl = document.querySelector('.hero-copy');
  if (copy && copyEl) {
    const node = invite.content.cloneNode(true);
    for (const k of Object.keys(copy)) node.querySelector(`[data-k="${k}"]`).textContent = copy[k];
    copyEl.replaceChildren(node);
    document.title = `${copy.title} · MyGymBro`;
  }

  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (!btn || !menu) return;
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    menu.inert = !open;
    document.body.classList.toggle('menu-open', open);
  };
  set(false);
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) set(false); });
})();
