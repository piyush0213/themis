(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- particle "claims network" background ---------- */
  const cv = $('#field'), ctx = cv.getContext('2d');
  let W, H, DPR, pts = [], mouse = { x: -9999, y: -9999 };
  const COLORS = ['46,230,197', '58,212,255', '139,108,255'];
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR;
    const n = Math.min(110, Math.floor(innerWidth * innerHeight / 14000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .25 * DPR, vy: (Math.random() - .5) * .25 * DPR,
      r: (Math.random() * 1.4 + .5) * DPR, c: COLORS[Math.floor(Math.random() * 3)]
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const L = 130 * DPR, M = 180 * DPR;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dxm = p.x - mouse.x, dym = p.y - mouse.y, dm = Math.hypot(dxm, dym);
      if (dm < M) { p.vx += dxm / dm * .02; p.vy += dym / dm * .02; }
      p.vx *= .99; p.vy *= .99;
      if (Math.abs(p.vx) < .05 * DPR) p.vx += (Math.random() - .5) * .02;
      if (Math.abs(p.vy) < .05 * DPR) p.vy += (Math.random() - .5) * .02;
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < L) {
          ctx.strokeStyle = `rgba(${p.c},${(1 - d / L) * .22})`;
          ctx.lineWidth = DPR * .6;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      ctx.fillStyle = `rgba(${p.c},.85)`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(draw);
  }
  size(); draw();
  addEventListener('resize', size);

  /* ---------- cursor glow, scroll progress ---------- */
  const glow = $('.cursor-glow'), bar = $('.progress');
  addEventListener('pointermove', e => {
    mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR;
    if (fine) glow.style.transform = `translate(${e.clientX - 260}px,${e.clientY - 260}px)`;
  }, { passive: true });
  if (!fine) glow.style.display = 'none';
  addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });

  /* ---------- decrypt headline ---------- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*<>/';
  function decrypt(el, delay) {
    const final = el.dataset.text; let f = 0;
    if (reduce) { el.textContent = final; return; }
    el.textContent = final.replace(/\S/g, ' ');
    setTimeout(function tick() {
      el.textContent = [...final].map((ch, i) => ch === ' ' ? ' ' : i < f / 2 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join('');
      if (f++ < final.length * 2) setTimeout(tick, 32); else el.textContent = final;
    }, delay);
  }
  $$('.decrypt').forEach((el, i) => decrypt(el, 250 + i * 380));

  /* ---------- split headings into words ---------- */
  $$('.sec-head h2, .display-2').forEach(h => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3 && n.textContent.trim()) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w.trim()) { frag.append(w); return; }
          const s = document.createElement('span'); s.className = 'word'; s.textContent = w; frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(h);
    $$('.word', h).forEach((w, i) => w.style.transitionDelay = (i * 55) + 'ms');
  });

  /* ---------- reveal + count-up on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.word', e.target).forEach(w => w.classList.add('in'));
    $$('.count', e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: .18, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = ((i % 4) * 90) + 'ms'; io.observe(el); });
  function countUp(el) {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1800;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- spotlight, tilt, magnetic ---------- */
  $$('.spot').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', (e.clientX - r.left) + 'px');
    el.style.setProperty('--y', (e.clientY - r.top) + 'px');
  }));
  if (fine && !reduce) {
    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `rotateX(${-py * 8}deg) rotateY(${px * 10}deg) translateZ(0)`;
      });
      el.addEventListener('pointerleave', () => el.style.transform = '');
    });
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .25) + 'px');
        el.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .35) + 'px');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------- live demo terminal (synthetic data) ---------- */
  const S = [
    [
      [['k', '$ '], ['w', 'themis explain --claim SYN-10482']],
      [['k', '› reading 835 · payer: '], ['v', 'SYNTHETIC PAYER A']],
      [['k', '  CLP*SYN-10482*4*1850.00*0.00~']],
      [['k', '  SVC*HC:72148*1850.00*0.00~   '], ['k', '(MRI lumbar spine, no contrast)']],
      [['k', '  CAS*'], ['a', 'CO*197'], ['k', '*1850.00~']],
      [],
      [['t', '■ ROOT CAUSE   '], ['w', 'No prior authorization on file for CPT 72148.']],
      [['k', '  source: CARC 197 (X12) · Payer A imaging auth policy §3.2']],
      [['t', '■ ACTION       '], ['w', 'Check auth portal for an existing auth number.']],
      [['k', '               found → corrected claim with auth (REF*G1)']],
      [['k', '               none  → request retro-auth, then appeal with records']],
      [['t', '■ DEADLINE     '], ['w', '61 days left'], ['k', ' (payer rule: 90 days from denial)']],
      [['t', '■ PRIORITY     '], ['a', 'HIGH · $1,850 at stake']],
      [['t', '■ DRAFT        '], ['w', 'Appeal letter ready (1 page, records list attached)']],
    ],
    [
      [['k', '$ '], ['w', 'themis explain --claim SYN-20917']],
      [['k', '› reading 835 · payer: '], ['v', 'SYNTHETIC PAYER C']],
      [['k', '  CLP*SYN-20917*4*240.00*0.00~']],
      [['k', '  CAS*'], ['a', 'CO*16'], ['k', '*240.00~  LQ*HE*'], ['a', 'N290'], ['k', '~']],
      [],
      [['t', '■ ROOT CAUSE   '], ['w', 'Rendering provider NPI missing or invalid.']],
      [['k', '  source: CARC 16 + RARC N290 (X12)']],
      [['t', '■ ACTION       '], ['w', 'Corrected claim — add rendering NPI (loop 2310B).']],
      [['k', '               rule-based fix · no appeal needed']],
      [['t', '■ DEADLINE     '], ['w', 'Within corrected-claim limit'], ['k', ' (confirm with payer)']],
      [['t', '■ PRIORITY     '], ['a', 'QUICK WIN · $240 · ~2 min of agent time']],
      [['t', '■ DRAFT        '], ['w', 'Corrected 837 ready for review']],
    ],
    [
      [['k', '$ '], ['w', 'themis explain --claim SYN-33150']],
      [['k', '› reading 835 · payer: '], ['v', 'SYNTHETIC PAYER B']],
      [['k', '  CLP*SYN-33150*4*960.00*0.00~']],
      [['k', '  CAS*'], ['a', 'CO*29'], ['k', '*960.00~']],
      [],
      [['t', '■ ROOT CAUSE   '], ['w', 'Received after the payer’s filing limit.']],
      [['k', '  source: CARC 29 (X12) · Payer B filing limit: 180 days']],
      [['t', '■ CHECK        '], ['w', 'Is there proof of timely filing?']],
      [['k', '               (clearinghouse acceptance report, 277CA)']],
      [['t', '■ ACTION       '], ['w', 'proof found → appeal with proof attached']],
      [['k', '               no proof  → not recoverable; flag upstream cause']],
      [['t', '■ HONEST CALL  '], ['a', 'Not every denial is winnable. Themis says so.']],
      [['t', '■ DRAFT        '], ['w', 'Appeal ready IF proof exists · else write-off note']],
    ]
  ];
  const term = $('#term'), approve = $('#approve'), status = $('#term-status');
  let run = 0, started = false;
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  async function play(i) {
    const id = ++run; term.innerHTML = ''; approve.disabled = true; approve.classList.remove('ok');
    approve.querySelector('span').textContent = 'Agent approves ✓';
    status.textContent = 'Analysing…';
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    let html = '';
    for (const line of S[i]) {
      for (const [cls, txt] of line) {
        const fast = cls === 'k';
        for (let c = 1; c <= txt.length; c += fast ? 3 : 1) {
          if (id !== run) return;
          term.innerHTML = html + `<span class="${cls}">${esc(txt.slice(0, c))}</span><span class="caret"></span>`;
          await wait(fast ? 6 : 14);
        }
        html += `<span class="${cls}">${esc(txt)}</span>`;
      }
      html += '\n'; term.innerHTML = html + '<span class="caret"></span>';
      await wait(line.length ? 140 : 260);
    }
    if (id !== run) return;
    approve.disabled = false;
    status.textContent = 'Waiting for the agent. Nothing is sent until a person clicks approve.';
  }
  approve.addEventListener('click', () => {
    approve.classList.add('ok'); approve.disabled = true;
    approve.querySelector('span').textContent = 'Approved ✓';
    status.textContent = 'Logged to the audit trail. (Demo only — nothing was sent.)';
  });
  $$('.demo-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.demo-tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    play(+b.dataset.s);
  }));
  new IntersectionObserver((es, o) => {
    if (es[0].isIntersecting && !started) { started = true; play(0); o.disconnect(); }
  }, { threshold: .35 }).observe($('.terminal'));
})();
