/* Page behaviour: envelope, guest name, three-sided couple card, countdown, sounds. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const guj = n => String(n).replace(/\d/g, d => '૦૧૨૩૪૫૬૭૮૯'[d]);
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));

/* ---- line art from the printed card ---- */
for (const el of $$('[data-art]')) {
  const a = ART[el.dataset.art];
  el.setAttribute('viewBox', `0 0 ${a.w} ${a.h}`);
  if (!el.hasAttribute('role')) el.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', a.d); p.setAttribute('fill-rule', 'evenodd');
  el.append(p);
}

/* ---- guest name: site-address#to=Name (the part after # never reaches the server) ---- */
const base = location.href.split('#')[0];
const guest = (() => { try { return new URLSearchParams(location.hash.slice(1)).get('to')?.trim().slice(0, 60); } catch { return ''; } })();
if (guest) { document.body.classList.add('has-guest'); $$('.guest').forEach(e => e.textContent = guest); if (guest.length > 20) $('.env-to').classList.add('long'); }

/* ---- sounds made in the browser: temple bell and dhol ---- */
let ac, muted = false;
const audio = () => { try { ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch {} return !muted && ac; };
function bell(f = 620, vol = .16) {
  const c = audio(); if (!c) return;
  [[1, 1, 3.2], [2.01, .5, 2.2], [2.99, .32, 1.5], [4.17, .2, .9], [5.43, .12, .5]].forEach(([m, a, d]) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.frequency.value = f * m; g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  });
}
function dhol() {
  const c = audio(); if (!c) return;
  [[0, 95], [.18, 170], [.3, 170], [.46, 95]].forEach(([w, f]) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + w;
    o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
    g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .24);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .26);
  });
}
$('#sound').onclick = e => { muted = !muted; e.currentTarget.setAttribute('aria-pressed', !muted); if (!muted) bell(); };

/* the sound button shows only over the mandap, so it never covers the text */
const over = new Set(), watch = new IntersectionObserver(es => { es.forEach(e => over[e.isIntersecting ? 'add' : 'delete'](e.target)); $('#sound').hidden = !over.size; }, { threshold: .25 });
watch.observe($('.hero')); watch.observe($('.closing'));

/* ---- horizontal drag helper ---- */
function drag(el, { start, move, end, tap }) {
  let x0, y0, on = false, moved = false;
  el.addEventListener('pointerdown', e => { if (e.button) return; on = true; moved = false; x0 = e.clientX; y0 = e.clientY; start?.(e); });
  addEventListener('pointermove', e => {
    if (!on) return; const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; move(dx, dy, e);
  });
  const up = e => { if (!on) return; on = false; moved ? end?.(e.clientX - x0) : e.type === 'pointerup' && tap?.(e); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

/* ---- envelope ---- */
const intro = $('#intro'), env = $('#env'), seal = $('#seal'), main = $('#main');
main.inert = true;
drag(env, {
  start: () => env.classList.add('drag'),
  move: (dx, dy) => { env.style.setProperty('--ry', Math.max(-38, Math.min(38, dx * .25)) + 'deg'); env.style.setProperty('--rx', Math.max(-20, Math.min(34, 8 - dy * .2)) + 'deg'); },
  end: rest, tap: rest
});
function rest() { env.classList.remove('drag'); env.style.setProperty('--ry', '0deg'); env.style.setProperty('--rx', '8deg'); }
let busy = false;
async function openEnvelope() {
  if (busy) return; busy = true;
  bell(); intro.classList.add('opening'); seal.classList.add('pop');
  await wait(350); env.classList.add('open');
  await wait(850); env.classList.add('rise');
  await wait(1500); intro.classList.add('gone'); main.inert = false; document.body.classList.remove('locked');
  dispatchEvent(new Event('envelope-open')); busy = false;
}
seal.onclick = openEnvelope;
$('#replay').onclick = () => {
  scrollTo({ top: 0, behavior: 'instant' }); main.inert = true; document.body.classList.add('locked');
  env.classList.remove('open', 'rise'); seal.classList.remove('pop'); intro.classList.remove('gone', 'opening');
  dispatchEvent(new Event('envelope-close')); seal.focus({ preventScroll: true });
};

/* ---- diyas: scene.js draws them, the names below are the real buttons ---- */
const diyas = $$('.diya'), hint = $('#heroHint');
diyas.forEach((b, i) => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => light(i); });
function light(i) {
  const b = diyas[i], lit = b.classList.toggle('lit');
  b.setAttribute('aria-pressed', lit);
  if (lit) bell([620, 740, 880][i], .12);
  const all = diyas.every(d => d.classList.contains('lit'));
  if (all) hint.textContent = 'ત્રણેય મંગલ દીપ પ્રગટ્યા · કંકોત્રી વાંચવા નીચે જાઓ';
  dispatchEvent(new CustomEvent('diya', { detail: { i, lit, all } }));
}
window.INVITE = { calm, drag, light, diyas };

/* ---- couple prism ---- */
const prism = $('#prism'), faces = $$('.face'), tabs = $$('#prismNav button');
let turn = 0;
function show(t) {
  turn = t; prism.style.setProperty('--a', -120 * t + 'deg');
  const k = ((t % 3) + 3) % 3;
  tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  faces.forEach((f, i) => f.setAttribute('aria-hidden', i !== k));
}
tabs.forEach((b, i) => b.onclick = () => { const k = ((turn % 3) + 3) % 3; let d = i - k; if (d > 1) d -= 3; if (d < -1) d += 3; show(turn + d); });
drag($('#prismStage'), {
  start: () => prism.classList.add('drag'),
  move: dx => prism.style.setProperty('--a', -120 * turn + dx * .32 + 'deg'),
  end: dx => { prism.classList.remove('drag'); show(turn - (Math.abs(dx) > 50 ? Math.sign(dx) : 0)); },
  tap: () => { prism.classList.remove('drag'); show(turn + 1); }
});
show(0);

/* ---- countdown moves on to the next ceremony by itself (Indian time) ---- */
const moments = [
  ['2027-01-27T07:15:00+05:30', 'ગણેશ સ્થાપન, તા. ૨૭/૦૧/૨૦૨૭, સવારે ૦૭:૧૫ કલાકે'],
  ['2027-01-28T12:30:00+05:30', 'બાદલ સંગ તૃષા, હસ્ત મેળાપ, તા. ૨૮/૦૧/૨૦૨૭, બપોરે ૧૨:૩૦ કલાકે'],
  ['2027-01-29T09:00:00+05:30', 'ધ્રુવી તથા અંજલી, હસ્ત મેળાપ, તા. ૨૯/૦૧/૨૦૨૭, સવારે ૦૯:૦૦ કલાકે']
].map(([t, l]) => [Date.parse(t), l]);
const cells = Object.fromEntries($$('#cd b').map(b => [b.dataset.u, b]));
function tick() {
  const now = Date.now(), next = moments.find(m => m[0] > now);
  if (!next) { $('#cd').hidden = true; $('#cd').style.display = 'none'; $('#cdTitle').textContent = 'નવદંપતીઓને શુભ આશીર્વાદ'; $('#cdNext').textContent = ''; return clearInterval(timer); }
  const s = Math.floor((next[0] - now) / 1000), v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
  $('#cdNext').textContent = next[1];
  for (const u in v) {
    const t = guj(String(v[u]).padStart(2, '0')), c = cells[u];
    if (c.textContent !== t) { c.textContent = t; c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); }
  }
}
const timer = setInterval(tick, 1000); tick();

/* ---- calendar links, swinging tags, dhol ---- */
$$('.cal').forEach(a => {
  a.target = '_blank'; a.rel = 'noopener';
  a.href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: a.dataset.title, dates: a.dataset.start + '/' + a.dataset.end, location: 'Vasna Kunpur, Mandal, Ahmedabad, Gujarat' });
});
const tags = $$('.tags li');
const swing = t => { if (!t.classList.contains('swing')) t.classList.add('swing'); };
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); setTimeout(swing, 90 * (tags.indexOf(e.target) % 4), e.target); } }), { threshold: .35 });
tags.forEach(t => { seen.observe(t); t.onpointerenter = t.onclick = () => swing(t); t.onanimationend = () => t.classList.remove('swing'); });
$$('.dhol').forEach(d => { d.onclick = () => { d.classList.remove('beat'); void d.offsetWidth; d.classList.add('beat'); dhol(); }; });

/* ---- share, and personal links for the family (#host) ---- */
const words = 'શુભ વિવાહ, તા. ૨૭/૨૮/૨૯ જાન્યુઆરી ૨૦૨૭. આપને ભાવભર્યું આમંત્રણ:\n';
const whatsapp = url => open('https://wa.me/?text=' + encodeURIComponent(words + url), '_blank', 'noopener');
$('#share').onclick = () => whatsapp(base);
const host = $('#host'), hName = $('#hostName'), link = () => base + (hName.value.trim() ? '#to=' + encodeURIComponent(hName.value.trim()) : '');
const upd = () => { $('#hostLink').textContent = link(); };
hName.oninput = upd;
hName.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
$('#hostSend').onclick = () => whatsapp(link());
$('#hostCopy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(link()); b.textContent = 'કોપી થઈ ગઈ'; } catch { b.textContent = 'ઉપરથી કોપી કરો'; } setTimeout(() => b.textContent = 'લિંક કોપી કરો', 1800); };
const maybeHost = () => { if (location.hash === '#host') { upd(); host.showModal(); } };
addEventListener('hashchange', maybeHost); maybeHost();
}
