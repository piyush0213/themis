(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- dot-matrix background (reacts to cursor) ---------- */
  const cv = $('#dots'), ctx = cv.getContext('2d');
  let W, H, DPR, mx = -9999, my = -9999, tmx = -9999, tmy = -9999, dirty = true;
  const GAP = 26;
  function size() { DPR = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; dirty = true; }
  function draw() {
    mx += (tmx - mx) * .14; my += (tmy - my) * .14;
    if (dirty || Math.abs(tmx - mx) > .5 || Math.abs(tmy - my) > .5) {
      ctx.clearRect(0, 0, W, H);
      const g = GAP * DPR, R = 150 * DPR;
      for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
        const d = Math.hypot(x - mx * DPR, y - my * DPR), k = Math.max(0, 1 - d / R);
        if (k > 0) { ctx.fillStyle = `rgba(255,79,0,${.25 + k * .75})`; ctx.beginPath(); ctx.arc(x, y, (1 + k * 2.6) * DPR, 0, 6.283); ctx.fill(); }
        else { ctx.fillStyle = 'rgba(11,11,11,.13)'; ctx.fillRect(x - .7 * DPR, y - .7 * DPR, 1.4 * DPR, 1.4 * DPR); }
      }
      dirty = false;
    }
    requestAnimationFrame(draw);
  }
  size(); draw();
  addEventListener('resize', size);

  /* ---------- cursor, progress, clock ---------- */
  const cur = $('.cursor'), bar = $('.progress');
  addEventListener('pointermove', e => {
    tmx = e.clientX; tmy = e.clientY; if (reduce) { mx = tmx; my = tmy; }
    cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px';
  }, { passive: true });
  document.addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a,button,summary')));
  addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });
  const clock = $('#clock');
  const tickClock = () => { clock.textContent = 'MOHALI · ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' IST'; };
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- claim ticket: DENIED -> PAID ---------- */
  const typed = $$('.ticket .typed'), sDen = $('.stamp.denied'), sPaid = $('.stamp.paid');
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function ticket() {
    if (reduce) { typed.forEach(el => el.textContent = el.dataset.text); sPaid.classList.add('on'); return; }
    for (;;) {
      typed.forEach(el => el.textContent = '—'); sDen.className = 'stamp denied'; sPaid.className = 'stamp paid';
      await pause(900); sDen.classList.add('on'); await pause(900);
      for (const el of typed) { const s = el.dataset.text; for (let i = 1; i <= s.length; i++) { el.textContent = s.slice(0, i); await pause(38); } await pause(260); }
      sDen.classList.add('struck'); await pause(550); sPaid.classList.add('on');
      await pause(4200);
    }
  }
  ticket();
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
  $$('.sec-head h2, .mega, .offer h2').forEach(h => {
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

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce) {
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
      [['t', '■ LIKELY CAUSE '], ['w', 'No prior auth on the claim for CPT 72148. Confirm.']],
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
      [['t', '■ LIKELY CAUSE '], ['w', 'Rendering provider NPI missing or invalid.']],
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
      [['t', '■ LIKELY CAUSE '], ['w', 'Payer says it arrived after the filing limit.']],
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
