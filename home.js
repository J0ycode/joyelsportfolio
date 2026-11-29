(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n, l = 4) => String(Math.max(0, Math.round(n))).padStart(l, '0');

  /* Theme toggle (persisted per viewer) */
  const root = document.documentElement;
  const themeBtn = $('#themeBtn');
  const setTheme = t => {
    root.dataset.theme = t;
    if (themeBtn) themeBtn.textContent = t === 'light' ? 'theme:light' : 'theme:dark';
    try { localStorage.setItem('theme', t); } catch (e) { /* storage blocked: theme stays for this visit */ }
  };
  let saved = 'dark';
  try { saved = localStorage.getItem('theme') || 'dark'; } catch (e) { /* storage blocked */ }
  setTheme(saved);
  themeBtn && themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));

  /* India clock */
  const clock = $('#clock');
  const tick = () => {
    if (!clock) return;
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date());
    clock.textContent = 'GMT+5:30 IN ' + t;
  };
  tick(); setInterval(tick, 15000);

  /* Cursor + coordinates */
  const coords = $('#coords'), cursor = $('#cursor');
  addEventListener('pointermove', e => {
    if (coords) coords.textContent = pad(e.clientX) + ' X ' + pad(e.clientY) + ' Y';
    if (cursor) cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
  }, { passive: true });
  $$('a, button, .tile').forEach(el => {
    el.addEventListener('pointerenter', () => cursor && cursor.classList.add('grow'));
    el.addEventListener('pointerleave', () => cursor && cursor.classList.remove('grow'));
  });

  /* Role cycle */
  const cycle = $('#cycle');
  const roles = ['WEB APPS', 'REST APIS', 'DASHBOARDS', 'PRODUCTS'];
  if (cycle && !reduced) {
    let i = 0;
    setInterval(() => { i = (i + 1) % roles.length; cycle.textContent = roles[i]; }, 2200);
  }

  /* Scroll reveal */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 }) : null;
  $$('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* Contact form: open the visitor's mail app, prefilled */
  const form = $('#contactForm');
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const v = n => form.elements[n].value.trim();
    const subject = v('subject') || ('Portfolio enquiry from ' + v('name'));
    const body = v('message') + '\n\n- ' + v('name') + ' (' + v('email') + ')';
    location.href = 'mailto:joyel2me@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    const btn = $('button[type="submit"]', form);
    const orig = btn.textContent;
    btn.textContent = 'Opening mail app...';
    setTimeout(() => { btn.textContent = orig; }, 4000);
  });
})();

// Highlight the menu item for the section in view
(() => {
  const links = [...document.querySelectorAll('.hud-nav a[href^="#"]')];
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const hero = document.querySelector('.hero');
  if (hero) targets.push(hero);
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id ? '#' + en.target.id : '';
      links.forEach(a => {
        if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  targets.forEach(t => spy.observe(t));
})();
