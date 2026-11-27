// ---------- Theme (dark default, remembered choice wins) ----------
const root = document.documentElement;
document.getElementById('themeToggle').addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
});

// ---------- Year ----------
document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Nav ----------
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    links.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

// ---------- Scroll reveal ----------
if (matchMedia('(prefers-reduced-motion: no-preference)').matches && 'IntersectionObserver' in window) {
  const els = document.querySelectorAll('.section__head, .project, .game, .playbook, .skill, .role, .contact, .metrics');
  els.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
}

// ---------- System map: wires + hover tracing ----------
(function sysmap() {
  const stage = document.getElementById('sysStage');
  const svg = document.getElementById('sysWires');
  const caption = document.getElementById('sysCaption');
  if (!stage || !svg) return;

  const EDGES = [
    ['c-android', 'e-workers'], ['c-alexa', 'e-workers'], ['c-web', 'e-workers'], ['c-web', 'e-firebase'],
    ['c-game', 'e-gateway'],
    ['e-workers', 's-api'], ['e-gateway', 's-game'], ['e-gateway', 's-orch'], ['e-firebase', 's-fn'],
    ['s-api', 'd-pg'], ['s-game', 'd-redis'], ['s-game', 'd-mysql'], ['s-orch', 'd-redis'], ['s-fn', 'd-fb'],
  ];
  const nodes = new Map([...stage.querySelectorAll('[data-node]')].map((n) => [n.dataset.node, n]));
  const bands = [...stage.querySelectorAll('[data-band]')];
  const defaultCaption = caption.innerHTML;
  const paths = [];

  function draw() {
    svg.innerHTML = '';
    paths.length = 0;
    const box = stage.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    EDGES.forEach(([a, b]) => {
      const na = nodes.get(a);
      const nb = nodes.get(b);
      if (!na || !nb) return;
      const ra = na.getBoundingClientRect();
      const rb = nb.getBoundingClientRect();
      const x1 = ra.right - box.left;
      const y1 = ra.top + ra.height / 2 - box.top;
      const x2 = rb.left - box.left;
      const y2 = rb.top + rb.height / 2 - box.top;
      const mx = (x1 + x2) / 2;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
      p.dataset.a = a;
      p.dataset.b = b;
      svg.appendChild(p);
      paths.push(p);
    });
  }

  // Everything reachable from a node, upstream and downstream.
  function connected(id) {
    const seen = new Set([id]);
    const walk = (cur, dir) => EDGES.forEach(([a, b]) => {
      const [from, to] = dir ? [a, b] : [b, a];
      if (from === cur && !seen.has(to)) { seen.add(to); walk(to, dir); }
    });
    walk(id, true);
    walk(id, false);
    return seen;
  }

  function focus(ids, text) {
    nodes.forEach((n, id) => {
      n.classList.toggle('is-on', ids.has(id));
      n.classList.toggle('is-dim', !ids.has(id));
    });
    paths.forEach((p) => {
      const on = ids.has(p.dataset.a) && ids.has(p.dataset.b);
      p.classList.toggle('is-on', on);
      p.classList.toggle('is-dim', !on);
    });
    caption.innerHTML = text;
  }

  function clear() {
    nodes.forEach((n) => n.classList.remove('is-on', 'is-dim'));
    bands.forEach((b) => b.classList.remove('is-on', 'is-dim'));
    paths.forEach((p) => p.classList.remove('is-on', 'is-dim'));
    caption.innerHTML = defaultCaption;
  }

  nodes.forEach((n, id) => {
    const on = () => {
      focus(connected(id), n.dataset.note);
      bands.forEach((b) => b.classList.add('is-dim'));
    };
    n.addEventListener('mouseenter', on);
    n.addEventListener('focus', on);
    n.addEventListener('mouseleave', clear);
    n.addEventListener('blur', clear);
  });

  bands.forEach((b) => {
    const on = () => {
      focus(new Set(b.dataset.band.split(' ')), b.dataset.note);
      bands.forEach((o) => o.classList.toggle('is-dim', o !== b));
      b.classList.add('is-on');
    };
    b.addEventListener('mouseenter', on);
    b.addEventListener('focus', on);
    b.addEventListener('mouseleave', clear);
    b.addEventListener('blur', clear);
  });

  draw();
  window.addEventListener('resize', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(stage);
})();

// ---------- Lite YouTube (loads the player only on click) ----------
document.querySelectorAll('.yt[data-yt]').forEach((el) => {
  el.addEventListener('click', () => {
    const id = el.dataset.yt;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
    iframe.title = el.getAttribute('aria-label') || 'Video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    el.replaceChildren(iframe);
    el.style.cursor = 'default';
  }, { once: true });
});

// ---------- Inline preview videos play only while visible ----------
const previews = document.querySelectorAll('video[data-autoplay]');
if (previews.length && 'IntersectionObserver' in window) {
  const vio = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()));
  }, { threshold: 0.4 });
  previews.forEach((v) => vio.observe(v));
}

// ---------- Lightbox (one group per [data-lb] container) ----------
(function lightbox() {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  let group = [];
  let i = 0;

  const show = () => {
    img.src = group[i].dataset.full;
    img.alt = group[i].querySelector('img')?.alt || '';
  };
  const open = (items, idx) => {
    group = items; i = idx; show();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };
  const step = (d) => { i = (i + d + group.length) % group.length; show(); };

  document.querySelectorAll('[data-lb]').forEach((box) => {
    const items = [...box.querySelectorAll('[data-full]')];
    items.forEach((btn, idx) => btn.addEventListener('click', () => open(items, idx)));
  });
  document.getElementById('lightboxClose').addEventListener('click', close);
  document.getElementById('lightboxPrev').addEventListener('click', () => step(-1));
  document.getElementById('lightboxNext').addEventListener('click', () => step(1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
})();
