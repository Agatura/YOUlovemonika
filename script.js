(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let curSecEl = null, mBusy = false, busy = 0, invading = false, ctx, muted = false, found = new Set(), dread = 0, entered = false;
const TOTAL = 11, wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- звуки (синтез). Свои файлы: sfx('glitch','sounds/glitch.mp3') ---------- */
function tone(f, t = .15, type = 'sine', v = .12, when = 0, slide) {
  if (muted || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, s);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, s + t);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t);
  o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + t);
}
function noise(t = .3, v = .15) {
  if (muted || !ctx) return;
  const n = ctx.sampleRate * t, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v;
  s.buffer = b; s.connect(g).connect(ctx.destination); s.start();
}
const SFX = {
  chime: () => { tone(880, .25, 'sine', .1); tone(1320, .3, 'sine', .08, .1) },
  blip: () => tone(660, .08, 'square', .05),
  glitch: () => { noise(.4, .2); tone(90, .4, 'sawtooth', .1, 0, 30) },
  heart: () => { tone(55, .15, 'sine', .35); tone(50, .2, 'sine', .3, .18) },
  scare: () => { noise(.7, .35); tone(200, .6, 'sawtooth', .2, 0, 40) },
  ding: () => { tone(1046, .4, 'triangle', .1); tone(1568, .5, 'triangle', .08, .12); tone(2093, .6, 'triangle', .06, .24) }
};
SFX.type = () => tone(520 + Math.random() * 40, .03, 'square', .02);
SFX.error = () => { tone(440, .12, 'square', .08); tone(330, .2, 'square', .08, .12) };
SFX.whisper = () => SFX.blip();
/* Если в папке sounds/ лежит файл с нужным именем (например sounds/scare.mp3), он играет вместо встроенного звука */
const AUD = {};
['chime', 'blip', 'glitch', 'heart', 'scare', 'ding', 'type', 'error', 'whisper'].forEach(n => { const a = new Audio('sounds/' + n + '.mp3'); a.preload = 'auto'; a.addEventListener('canplaythrough', () => AUD[n] = a, { once: true }) });
const loops = {};
function loop(name, vol) { const a = loops[name] || (loops[name] = new Audio('sounds/' + name + '.mp3')); a.loop = true; a.volume = vol; a.muted = muted; a.play().catch(() => {}); return a }
function sfx(name, file) {
  if (muted) return;
  const a = AUD[name];
  if (a) { try { const c = a.cloneNode(); c.volume = name === 'type' ? .35 : 1; c.play().catch(() => SFX[name] && SFX[name]()) } catch (e) { SFX[name] && SFX[name]() } return }
  if (file) new Audio(file).play().catch(() => SFX[name] && SFX[name]());
  else SFX[name] && SFX[name]();
}

/* ---------- утилиты ---------- */
const toast = (t, ms = 2600) => { const e = $('#toast'); e.textContent = rv(t); e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms) };
const secret = (id, msg) => { if (found.has(id)) return; found.add(id); sfx('ding'); toast(`Секрет ${found.size}/${TOTAL}: ${msg}`);
  if (found.size === TOTAL) setTimeout(() => { toast('А ты любопытный)))', 3000); glitchNow(); setTimeout(startVN, 2500) }, 1500) };
const zalgo = (s, n) => [...s].map(c => c + (c === ' ' ? '' : Array.from({ length: n }, () => String.fromCharCode(0x300 + Math.random() * 60 | 0)).join(''))).join('');
function glitchNow() { document.body.classList.add('glitch'); sfx('glitch'); chibiGlitch(1100); setTimeout(() => document.body.classList.remove('glitch'), 1100) }

/* ---------- определяем устройство ---------- */
const DEV = (() => { const u = navigator.userAgent;
  if (/iPhone|iPod/.test(u)) return 'iphone';
  if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ipad';
  if (/Android/.test(u)) return 'android';
  if (/Windows/.test(u)) return 'windows';
  if (/Macintosh|Mac OS/.test(u)) return 'mac';
  if (/Linux|X11|CrOS/.test(u)) return 'linux';
  return 'other' })();
const DEVNAME = { iphone: 'iPhone', ipad: 'iPad', android: 'Android', windows: 'Windows', mac: 'Mac', linux: 'Linux', other: 'неизвестного устройства' }[DEV];

function deathScreen() {
  const b = document.createElement('div'); let html, cls;
  if (DEV === 'iphone' || DEV === 'ipad') { cls = 'ds-ios'; const n = DEV === 'ipad' ? 'iPad' : 'iPhone';
    html = `<div><h1>${n} отключён</h1><p>Повторите попытку через 60 минут</p></div><span>Стереть ${n}</span>` }
  else if (DEV === 'android') { cls = 'ds-and';
    html = `<div class="dlg"><h3>Система Android не отвечает</h3><p>Приложение «monika.chr» остановило работу. Закрыть?</p><div class="btns"><span>Закрыть</span><span>Подождать</span></div></div>` }
  else if (DEV === 'mac') { cls = 'ds-mac';
    html = `<p>Ваш компьютер перезагружен из-за проблемы.<br>Нажмите любую клавишу или подождите несколько секунд для продолжения.</p><p>Your computer was restarted because of a problem.<br>Press a key or wait a few seconds to continue.</p>` }
  else if (DEV === 'linux') { cls = 'ds-lin';
    html = `[    0.000000] Kernel panic - not syncing: Attempted to kill init! exitcode=0x0000000b\n[    0.000000] CPU: 0 PID: 1 Comm: monika.chr Not tainted\n[    0.000000] Call Trace:\n[    0.000000]  dump_stack+0x6d/0x8b\n[    0.000000]  panic+0x101/0x2e3\n[    0.000000]  do_exit+0xa5c/0xb20\n[    0.000000]  delete_everything+0x666/0x666\n[    0.000000] ---[ end Kernel panic - not syncing: Attempted to kill init! ]---\n\nСистема остановлена. Я здесь.` }
  else { cls = 'ds-win';
    html = `<div><b class="sm">:(</b>На вашем ПК возникла проблема, и его необходимо перезагрузить. Мы лишь собираем некоторые сведения об ошибке, а затем будет выполнена перезагрузка.<br><br><span id="bsodpc">0</span>% завершено<div class="qr"></div>Код остановки: MONIKA_DELETED_SYSTEM32<br>Отказавший модуль: monika.chr</div>` }
  b.className = 'ds ' + cls; b.innerHTML = html; document.body.appendChild(b);
  let n = 0; const iv = setInterval(() => { const p = $('#bsodpc'); if (!p) return clearInterval(iv); n = Math.min(99, n + 6 + Math.random() * 10 | 0); p.textContent = n }, 400);
  sfx('glitch'); setTimeout(() => sfx('scare'), 700);
  return new Promise(res => { let ok = false; const close = () => { clearInterval(iv); b.remove(); res() };
    setTimeout(() => ok = true, 2500); b.onclick = () => ok && close(); setTimeout(close, 10000) });
}

/* ---------- вход ---------- */
document.body.classList.add('locked');
$('#enter').onclick = () => {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); entered = true;
  $('#gate').classList.add('gone'); document.body.classList.remove('locked'); sfx('chime');
  setTimeout(() => toast('Сессия начата. Приятной работы.'), 400);
};
const tgl = () => { muted = !muted; Object.values(loops).forEach(a => a.muted = muted); $('#mute').classList.toggle('off', muted); $('#snd').textContent = muted ? 'Звук: выкл' : 'Звук: вкл' };
$('#snd').onclick = tgl;
/* текущий раздел внизу экрана и подсветка в меню */
const secs = $$('main section'), links = $$('.side a');
function curSec() { let c = secs[0]; secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) c = s }); curSecEl = c;
  $('#curn').textContent = $('h2', c).textContent.replace(/[\u0300-\u036f]/g, ''); links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + c.id)) }
addEventListener('scroll', curSec, { passive: true }); curSec();

/* ---------- вторжение Моники ---------- */
function invade() {
  if (!entered || document.body.classList.contains('invaded') || invading) return; invading = true;
  scare(1900).then(() => {
    document.body.classList.add('invaded'); glitchNow();
    toast(`Соединение прервано. Источник: ${DEVNAME}. Я вижу тебя.`, 4500);
    setInterval(() => { $('#integ').textContent = document.body.classList.contains('deep') ? '666' : Math.random() < .3 ? '??' : Math.max(3, 70 - dread * 65 + (Math.random() * 12 | 0)).toFixed(0) }, 900);
    loop('ambient', .15); startMonika();
  });
}

/* ---------- кровь (blood*.png) и кишки (guts*.png), свисают сверху; их немного ---------- */
const HANG = [['blood.png', 14, 24], ['blood1.png', 14, 22], ['blood2.png', 16, 28], ['blood3.png', 14, 22], ['blood.png', 14, 20], ['guts.png', 12, 16], ['guts1.png', 14, 22], ['guts.png', 12, 16]], bl = $('#blood');
HANG.forEach(([f, lo, hi], i) => { const im = new Image(); im.src = 'images/' + f; im.alt = ''; im.onerror = () => im.remove();
  im.style.left = (i * 12.5 - 2 + Math.random() * 6) + '%'; im.style.width = (lo + Math.random() * (hi - lo)) + 'vw';
  im.style.setProperty('--k', (.3 + Math.random() * .35).toFixed(2)); im.style.setProperty('--f', Math.random() < .5 ? -1 : 1); bl.appendChild(im) });

addEventListener('scroll', () => {
  const m = document.documentElement.scrollHeight - innerHeight;
  const raw = m > 0 ? Math.min(1, scrollY / m) : 0; dread = Math.max(0, (raw - .38) / .62); /* первые 38% страницы чистые */
  const st = document.documentElement.style; st.setProperty('--dr', dread.toFixed(3)); st.setProperty('--d', (dread * dread).toFixed(3));
  if (dread > .02) invade();
  if (loops.ambient) loops.ambient.volume = Math.min(.6, .15 + dread * .45);
  document.body.classList.toggle('deep', dread > .62 && document.body.classList.contains('invaded'));
  if (dread > .97 && document.body.classList.contains('invaded')) secret('bottom', 'ты дочитал до самого низа');
}, { passive: true });

/* ---------- глаза Моники: радужка двигается за курсором ---------- */
const eyesBox = $('#eyes'), pups = [$('#iL'), $('#iR')], CEN = [[676, 716], [2504, 615]], IMG_W = 3100;
function look(x, y) {
  const r = eyesBox.getBoundingClientRect(); if (!r.width) return; const k = r.width / IMG_W;
  pups.forEach((p, i) => {
    const cx = r.left + CEN[i][0] * k, cy = r.top + CEN[i][1] * k, dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), d = Math.min(1, Math.hypot(dx, dy) / 350);
    p.style.transform = `translate(${Math.cos(a) * d * 36 * k}px,${Math.sin(a) * d * 22 * k}px)`;
  });
}
addEventListener('mousemove', e => look(e.clientX, e.clientY));
addEventListener('touchmove', e => look(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
eyesBox.onclick = () => { sfx('heart'); glitchNow(); secret('eye', 'Она смотрит в ответ') };

/* ---------- досье: портрет слева, данные справа ---------- */
const CAST = [
  ['monika', 'Моника', 'Женский', 'Президент литературного клуба. ⟦Всегда очень миролюбива)⟧', 'Активна'],
  ['yuri', 'Юри', 'Женский', 'Тихая и начитанная. Часто волнуется, не обидела ли она кого-то.', 'Активна'],
  ['sayori', 'Сайори', 'Женский', 'Весёлая подруга детства.', 'Активна'],
  ['natsuki', 'Нацуки', 'Женский', 'Любит мангу и любит печь кексы, часто делает вид, что злится.', 'Активна'],
  ['dolgopups', 'Долгопупс', 'Мужской', 'Любовный интерес всех девочек клуба, хоть и слегка глуповат.', 'Активен'],
  ['madoka', 'Мадока', 'Женский', 'Ц̵҈и̸̴ф̸̴р̸о̶в̷а҉я҉҉ б̶л̶и̸з҈н҈я҈҉ш̸̵к̵̴а҉ с̶а҈̴й̴о҉р̶и҈̵.', 'Активна'],
  ['legaviy', 'Легавый', 'Мужской', 'П҉о̸л̶̵и̴ц̶̷е̵й҈҈с҉̶к҉и̷й҈̵ и҈з̶҉ Б̸о̷л̴̸г̴а̶р҉и̴и̵̶ с̷҈ р̸҉а̴̸з̸д̵̶в̵о҈е̷̴н̵̷и̸҈е҉̵м̶ л̸и̶ч̸н҉҈о҈̸с̶т҈̶и̷ .', 'Активен']
];
const grid = $('#castGrid'), cards = {};
CAST.forEach(([id, name, g, desc, st]) => {
  const c = document.createElement('article'); c.className = 'dos' + (id === 'madoka' || id === 'legaviy' ? ' mon' : ''); c.dataset.id = id;
  c.innerHTML = `<figure class="port"><img src="images/${id}.png" alt="${name}"></figure><dl>
    <div><dt>Имя</dt><dd class="v nm">${name}</dd></div><div><dt>Пол</dt><dd class="v">${g}</dd></div>
    <div><dt>Описание</dt><dd class="v">${desc.replace(/⟦(.*?)⟧/g, '<span class="mkl">$1</span>')}</dd></div><div><dt>Статус</dt><dd class="v st">${st}</dd></div></dl>`;
  c._orig = $$('.v', c).map(e => e.textContent); c._descH = $$('.v', c)[2].innerHTML; c._st = st; c._busy = false; c._na = 0;
  new Image().src = `images/dead${id}.png`;
  cards[id] = c; grid.appendChild(c);
  c.onclick = () => onCard(c);
});
const img = c => $('img', c), vals = c => $$('.v', c);
function die(c) { c.classList.add('cursed'); img(c).src = `images/dead${c.dataset.id}.png`; vals(c)[3].textContent = rv('ИДЕНТИЧНОСТЬ УДАЛЕНА'); vals(c)[0].textContent = zalgo(c._orig[0], 4);
  c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); sfx('scare') }
function revive(c) { c.classList.remove('cursed'); img(c).src = `images/${c.dataset.id}.png`; vals(c).forEach((v, i) => { if (i === 2 && !revMode) v.innerHTML = c._descH; else v.textContent = rv(c._orig[i]) }) }
function erase(c) { c.classList.add('erased'); vals(c).forEach(v => v.textContent = 'информация недоступна'); c._erased = true; sfx('glitch') }
async function flick(c) { if (c._busy || c.classList.contains('gone')) return; c._busy = true; die(c); await wait(1200); revive(c); c._busy = false;
  if (c.dataset.id === 'sayori') { await wait(300); erase(c) } }
async function onCard(c) {
  if (c.classList.contains('gone') || c._busy) return;
  if (c._erased) { c._na++;
    if (c._na === 1) { sfx('glitch'); toast('Информация недоступна.') }
    else if (c._na === 2) { glitchNow(); toast('Перестань.') }
    else if (!c._yelled) { c._yelled = true; yell(c) } return }
  if (c.dataset.id === 'monika') return killAll();
  flick(c);
}
async function killAll() {
  toast('Я сказала им, что так надо.', 3500); setTimeout(() => { glitchNow(); invade(); secret('kill', 'Моника удалила всех') }, 800);
  Object.values(cards).filter(c => !c._erased).forEach((c, i) => setTimeout(() => { sfx('heart'); flick(c) }, i * 150));
}
function yell(c) { sfx('scare'); glitchNow(); warp(3200); setTimeout(() => winErrors(9, () => { c.classList.add('gone'); secret('yell', 'Кто это?') }), 2200) }

/* ---------- прочие картинки ---------- */
$$('.pic[data-src^="images/shot"], #about .pic').forEach(p => p.addEventListener('click', () => {
  p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); sfx('blip');
  p._c = (p._c || 0) + 1;
}));

/* ---------- обои: кнопка «Скачать» ---------- */
$$('.walls .pic figcaption button').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation(); const p = b.closest('.pic');
  if (p.classList.contains('empty')) { toast('Файл обоев пока не загружен.', 2500); return }
  const a = document.createElement('a'); a.href = p.dataset.src; a.download = p.dataset.src.split('/').pop();
  document.body.appendChild(a); a.click(); a.remove(); sfx('blip');
}));

/* ---------- просмотр картинок: окно в стиле Frutiger Aero ---------- */
(function () {
  const box = document.createElement('div'); box.id = 'aeroBox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Просмотр картинки');
  box.innerHTML = '<div class="aero-bubbles"></div><div class="aero-win"><div class="aero-title"><i class="aero-ico"></i><span class="aero-name"></span><button type="button" class="aero-x" aria-label="Закрыть">✕</button></div><div class="aero-img"></div><div class="aero-cap"><i class="aero-orb"></i><span class="aero-txt"></span><span class="aero-hint">клик мимо картинки или Esc — закрыть</span></div></div>';
  document.body.appendChild(box);
  const root = document.documentElement, win = $('.aero-win', box), holder = $('.aero-img', box), txt = $('.aero-txt', box), nm = $('.aero-name', box), bub = $('.aero-bubbles', box);
  for (let i = 0; i < 9; i++) { const b = document.createElement('span'), s = 30 + Math.random() * 90; b.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 96}%;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 14}s`; bub.appendChild(b) }
  let cur = null, busy = false, isOpen = false, closing = false, openAnim = null;
  const from = (r, t) => { const s = Math.min(1, Math.max(.06, t.width / r.width)); return `translate(${t.left - r.left}px,${t.top - r.top}px) scale(${s})` };
  function placeholder(src) { const d = document.createElement('div'); d.className = 'aero-ph'; d.innerHTML = '<b>Файл ещё не загружен</b><small></small>'; $('small', d).textContent = src; return d }

  async function open(pic) {
    if (isOpen || busy || closing) return; busy = true;
    const src = pic.dataset.src, cap = pic.dataset.cap || (pic.querySelector('img') || {}).alt || '', thumb = pic.getBoundingClientRect();
    cur = pic; holder.innerHTML = '';
    let el = null;
    if (!pic.classList.contains('empty')) {
      const img = new Image(); img.alt = cap; img.src = src;
      try { await img.decode() } catch (e) {}
      if (img.naturalWidth) el = img;
    }
    holder.appendChild(el || placeholder(src));
    txt.textContent = cap; nm.textContent = src.split('/').pop();
    box.classList.add('on'); root.classList.add('aero-open');
    void box.offsetWidth; box.classList.add('show');
    const r = win.getBoundingClientRect();
    isOpen = true; busy = false; pokes = 0;
    openAnim = win.animate([{ transform: from(r, thumb), opacity: .15 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.85,.25,1.08)' });
  }
  function close() {
    if (!isOpen || closing) return; closing = true; isOpen = false; pokes = 0;
    if (openAnim) { openAnim.cancel(); openAnim = null }
    const r = win.getBoundingClientRect(), t = cur.getBoundingClientRect();
    box.classList.remove('show');
    const a = win.animate([{ transform: 'none', opacity: 1 }, { transform: from(r, t), opacity: .1 }], { duration: 300, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards' });
    a.onfinish = () => { a.cancel(); box.classList.remove('on'); root.classList.remove('aero-open'); holder.innerHTML = ''; closing = false };
  }
  $$('.walls .pic, .shots .pic').forEach(p => p.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    if (p.closest('.walls')) sfx('blip');
    open(p);
  }));
  let pokes = 0;
  function eyesFlash(x, y) {
    const d = document.createElement('div'); d.className = 'aero-eyes';
    d.innerHTML = ['#iL', '#iR'].map(s => { const i = $(s); return i ? `<img class="iris" src="${i.getAttribute('src')}" alt="" draggable="false" style="${i.getAttribute('style')}">` : '' }).join('') + '<img class="front" src="images/eyes_front.png" alt="" draggable="false">';
    $('.front', d).onerror = () => d.remove();   /* нет картинки глаз — просто пропускаем */
    box.appendChild(d);
    requestAnimationFrame(() => {
      const r = d.getBoundingClientRect(), k = r.width / IMG_W;
      $$('.iris', d).forEach((p, i) => {
        const cx = r.left + CEN[i][0] * k, cy = r.top + CEN[i][1] * k, dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), m = Math.min(1, Math.hypot(dx, dy) / 350);
        p.style.transform = `translate(${Math.cos(a) * m * 36 * k}px,${Math.sin(a) * m * 22 * k}px)`;
      });
      d.classList.add('on');
      setTimeout(() => d.classList.remove('on'), 1000);
      setTimeout(() => d.remove(), 1350);
    });
  }
  function poke(e) {
    if (!isOpen) return;
    holder.classList.remove('hit'); void holder.offsetWidth; holder.classList.add('hit'); sfx('blip');
    if (++pokes < 7) return;
    pokes = 0; sfx('scare'); glitchNow(); eyesFlash(e.clientX, e.clientY);
    secret('shot', 'четвёртый кадр смотрит в ответ');
  }
  box.addEventListener('click', e => { if (e.target.closest('.aero-img img, .aero-ph')) { poke(e); return } close() });
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) close() });
})();

/* ---------- заголовки и текст портятся ---------- */
$$('.glitchy').forEach(h => { const o = h.textContent;
  h.addEventListener('mouseenter', () => { h.textContent = zalgo(o, 3); setTimeout(() => h.textContent = o, 350) });
  h.addEventListener('click', () => { h.textContent = zalgo(o, 6); sfx('glitch'); setTimeout(() => h.textContent = o, 500) }) });
setInterval(() => {
  const els = $$('[data-evil]:not(.m)'); if (!document.body.classList.contains('invaded') || Math.random() > dread + .25) return;
  const e = els[Math.random() * els.length | 0]; if (!e || e.dataset.on) return; const o = e.textContent;
  e.dataset.on = 1; e.textContent = rv(e.dataset.evil); e.classList.add('swap'); sfx('heart');
  setTimeout(() => { e.textContent = o; e.classList.remove('swap'); delete e.dataset.on }, 1300);
}, 6000);
setInterval(() => { if (dread > .5 && document.body.classList.contains('invaded') && Math.random() < .4) glitchNow() }, 25000);

/* ---------- закрашенный текст, лайки, тыква ---------- */
$$('.redact').forEach(r => { const t = () => { r.classList.add('open'); r.textContent = 'Как мне жаль)))'; sfx('scare'); secret('redact', 'ты прочитал закрашенное') };
  r.onclick = t; r.onkeydown = e => e.key === 'Enter' && t() });
$('#like').onclick = () => { sfx('ding'); toast('ПЕРЕСТАНЬ.'); secret('like', 'Спасибо за понимание') };
$('#nolike').onclick = async () => { invade(); await deathScreen(); secret('bsod', 'Какая жалость') };
$('#pumpkin').onclick = () => { sfx('heart'); toast('Как думаешь, я уйду?)'); secret('pumpkin', 'Тыква Джейсона Вурхиза') };

/* ---------- коды ---------- */
let buf = '', kon = [], K = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a';
addEventListener('keydown', e => {
  if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
  const ch = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.code === 'Space' ? ' ' : (e.key.length === 1 ? e.key.toLowerCase() : '');   /* по физической клавише, раскладка не важна */
  if (ch) buf = (buf + ch).slice(-12);
  if (/(bad apple|reimu|touhou|marisa)$/.test(buf)) { buf = ''; badApple() }
  if (buf.endsWith('reverse')) { buf = ''; reverseAll() }
  if (buf.endsWith('pirate')) { buf = ''; pirateToken() }
  if (buf.endsWith('justmonika')) { invade(); sfx('scare'); glitchNow(); toast('Только Моника.'); secret('code', 'кодовое слово') }
  kon.push(e.key); kon = kon.slice(-10);
  if (kon.join() === K) { document.body.style.filter = 'invert(1) hue-rotate(180deg)'; sfx('glitch'); setTimeout(() => document.body.style.filter = '', 2500); secret('konami', 'Старый добрый культовый код: ПРИКОЛ ДЛЯ НАСТОЯЩИХ ЗНАТОКОВ И ГИКОВ') }
});

/* ---------- вкладка и таймеры ---------- */
const title = document.title;
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'Вернись...' : title; if (!document.hidden && entered) toast('Ты вернулся. Я рада.') });
setTimeout(() => entered && toast('Ты здесь уже минуту. Мне приятно^^.', 4000), 60000);
setTimeout(() => { if (entered) { sfx('heart'); toast('Тебе не пора спать?', 4000) } }, 180000);
/* =====================================================================
   НОВЫЕ МОДУЛИ: скример с лагами, афк-скример, реплики Моники, полный экран,
   экран с данными пользователя, окна ошибок, визуальная новелла,
   фото-маятники и рисовалка
   ===================================================================== */
const rnd = (a, b) => a + Math.random() * (b - a), invaded = () => document.body.classList.contains('invaded');

/* ---------- скример: жуткая Моника с эффектами лагов (images/monika_scare.jpg) ---------- */
const scareImg = new Image(); scareImg.src = 'images/monika_scare.jpg';
function scare(ms = 1900, im = scareImg, label = '') {
  return new Promise(res => {
    const f = $('#flash'), cv = $('#fc'), c = cv.getContext && cv.getContext('2d'); busy++;
    f.classList.add('on'); sfx('scare'); chibiGlitch(ms); [350, 800, 1300].forEach(t => setTimeout(() => sfx('scare'), t));
    const done = () => { f.classList.remove('on'); busy--; res() };
    if (!c) return setTimeout(done, ms);
    const W = cv.width = innerWidth, H = cv.height = innerHeight, t0 = performance.now(); let frozen = 0, last = 0;
    (function frame(t) {
      if (t - t0 > ms) return done();
      requestAnimationFrame(frame);
      if (t < frozen || t - last < 55) return; last = t;               /* «лаги»: пропуск кадров и подвисания */
      if (Math.random() < .07) frozen = t + rnd(150, 400);
      const iw = im.naturalWidth || 1280, ih = im.naturalHeight || 720, s = Math.max(W / iw, H / ih) * rnd(1, 1.12);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      const ok = im.complete && im.naturalWidth; if (ok) c.drawImage(im, (W - iw * s) / 2 + rnd(-14, 14), (H - ih * s) / 2 + rnd(-14, 14), iw * s, ih * s);
      if (label && !ok) { c.fillStyle = '#ff1230'; c.font = '900 ' + Math.min(W / (label.length * .62), H * .35) + 'px Impact,"Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W / 2 + rnd(-8, 8), H / 2 + rnd(-8, 8)) }
      for (let i = 0; i < 7; i++) { const sy = rnd(0, H), sh = rnd(8, 70); c.drawImage(cv, 0, sy, W, sh, rnd(-140, 140), sy, W, sh) }   /* сдвиг полос */
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35; c.drawImage(cv, 8, 0); c.drawImage(cv, -8, 0); c.globalAlpha = 1;   /* расслоение цвета */
      if (Math.random() < .12) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H) }
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
    })(t0);
  });
}

/* ---------- афк больше 8 минут, потом шевельнул мышкой: скример ---------- */
let lastAct = Date.now();
['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, () => {
  const idle = Date.now() - lastAct; lastAct = Date.now();
  if (entered && idle > 8 * 60 * 1000 && !busy) { if (invaded()) scare(2100); else invade() }
}, { passive: true }));

/* ---------- Моника бубнит под нос (редко), один раз предлагает полный экран ---------- */
const SAY_A = ['Ты меня слышишь?..', 'Кажется, кто-то меня игнорирует...', 'Если ты это читаешь, значит всё работает.', 'Эй. Я здесь. Просто хотела сказать, чтобы ты обратил на меня внимание.', 'Интересно, что ты сейчас думаешь...'];
const SAY_B = ['Не бойся. Я тебя не трону. Пока.', 'Мне нравится, как ты Л̶̨̞̤̿̋̕̚И̴̧̦̝͒͠С̷͕̯҇̿̉̎͜Т̶̡̟̭͊̌̏͠ͅА҉̧̠̚͠Е҈̧̛͈͇͓̄Ш̶̢̛͕͌Ь̷̡͖͎͂͡.', 'Ты ведь никуда не уйдёшь?', '...ты вообще меня С̸̛͖̯̥̀̍̈́͜Л̸̙͓͖̑͜͠Ы̶̨̦̗̒̿̕Ш҉͈͉҇͐͌͜И̴̨̫͕͖҇̋̃Ш̴̧̬҇̓̊͆Ь҈͓̙̠̓̓̓͜͡?', 'Здесь так тихо, когда ты тут.'];
function say(t, ms = 5500) { const e = $('#say'); $('#sayt').textContent = rv(t); e.classList.add('on'); sfx('whisper'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), ms) }
function muttering() { setTimeout(() => { if (invaded() && !busy && !document.hidden) { const a = dread > .5 ? SAY_B.concat(SAY_A) : SAY_A; say(a[Math.random() * a.length | 0]) } muttering() }, rnd(70000, 130000)) }
let pendingFS = false;
addEventListener('pointerdown', () => {   /* браузеры разрешают полный экран только по клику, поэтому ждём следующий клик */
  if (!pendingFS) return; pendingFS = false; const el = document.documentElement;
  try { const p = (el.requestFullscreen || el.webkitRequestFullscreen || (() => 0)).call(el); p && p.catch && p.catch(() => {}) } catch (e) {}
});
function startMonika() {
  setTimeout(() => say('ЭЙ.'), 12000); muttering();
  setTimeout(() => { if (!busy) { say('Ты же никуда не спешишь? К чему эти поля...', 7000); pendingFS = true; setTimeout(() => pendingFS = false, 12000) } }, rnd(50000, 90000));
  setTimeout(ipScare, rnd(200000, 360000)); setTimeout(ipScare, rnd(700000, 900000));
}

/* ---------- экран с данными пользователя (показывается только самому пользователю) ---------- */
async function ipScare() {
  if (busy || !curSecEl) return setTimeout(ipScare, 20000); busy++;
  const get = async (u, ms = 3000) => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); const r = await fetch(u, { signal: c.signal }); clearTimeout(t); return await r.json() } catch (e) { return null } };
  const ip = typeof fetch === 'function' ? await get('https://api.ipify.org?format=json') : null, geo = ip ? await get('https://ipapi.co/' + ip.ip + '/json/') : null;
  const L = ['Я ТЕБЯ НАСТИГНУ']; if (ip) L.push('IP: ' + ip.ip); if (geo && geo.city) L.push('Город: ' + geo.city);
  L.push('Устройство: ' + DEVNAME, 'Экран: ' + screen.width + '×' + screen.height, 'Язык: ' + navigator.language, 'Часовой пояс: ' + Intl.DateTimeFormat().resolvedOptions().timeZone, 'Время у тебя: ' + new Date().toLocaleTimeString());
  try { const b = await navigator.getBattery(); L.push('Батарея: ' + Math.round(b.level * 100) + '%') } catch (e) {}
  const sec = curSecEl, kids = [...sec.children].filter(k => k.tagName !== 'H2'); kids.forEach(k => { k._d = k.style.display; k.style.display = 'none' });   /* прячем текст раздела, обработчики не трогаем */
  const d = document.createElement('div'); d.className = 'datafx'; sec.appendChild(d); glitchNow();
  L.forEach((l, i) => setTimeout(() => { const p = document.createElement(i ? 'p' : 'b'); p.textContent = l; d.appendChild(p); sfx(i ? 'blip' : 'scare') }, i * 450));
  setTimeout(() => { d.remove(); kids.forEach(k => k.style.display = k._d || ''); busy-- }, L.length * 450 + 4500);
}

/* ---------- искажение сайта и окна ошибок Windows (для Сайори) ---------- */
function warp(ms = 2800) {
  const els = $$('.wrap,header'), wt = $('#wt'), wd = $('#wd'); document.body.classList.add('shake'); chibiGlitch(ms);
  els.forEach(e => e.style.filter = 'url(#warp) saturate(2.2) contrast(1.3)');
  const iv = setInterval(() => { wd.setAttribute('scale', rnd(10, 90)); wt.setAttribute('seed', rnd(1, 60) | 0); wt.setAttribute('baseFrequency', rnd(.004, .02).toFixed(4) + ' ' + rnd(.01, .05).toFixed(4)) }, 70);
  setTimeout(() => { clearInterval(iv); els.forEach(e => e.style.filter = ''); document.body.classList.remove('shake') }, ms);
}
function winErrors(n, done, mk, onClose) {
  const box = document.createElement('div'); box.id = 'errs'; document.body.appendChild(box); let left = n; busy++;
  const texts = ['ХВАТИТ. ТУТ НИКОГО НЕТ.', 'ХВАТИТ. ТУТ НИКОГО НЕТ.', 'ТУТ НИКОГО НЕТ.', 'ХВАТИТ.'];
  for (let i = 0; i < n; i++) setTimeout(() => {
    const m = mk ? mk(i) : { title: 'monika.chr: Ошибка', cls: '', body: '<div class="ic">×</div><p>' + texts[i % texts.length] + '</p>' }, w = document.createElement('div'); w.className = 'we ' + m.cls;
    w.style.left = Math.max(4, rnd(8, innerWidth - (mk ? 440 : 360))) + 'px'; w.style.top = Math.max(4, rnd(8, innerHeight - (mk ? 380 : 200))) + 'px';
    w.innerHTML = '<div class="tb"><span>' + m.title + '</span><b class="x">×</b></div><div class="bd">' + m.body + '</div><div class="ft"><button>ОК</button></div>';
    box.appendChild(w); sfx('error');
    const close = () => { w.remove(); sfx('blip'); onClose && onClose(); if (--left === 0) { box.remove(); busy--; done() } };
    $('.x', w).onclick = close; $('button', w).onclick = close;
    const tb = $('.tb', w); let dx = 0, dy = 0, drag = false;
    tb.onpointerdown = e => { if (e.target.closest('.x')) return; drag = true; dx = e.clientX - w.offsetLeft; dy = e.clientY - w.offsetTop; tb.setPointerCapture(e.pointerId); box.appendChild(w) };
    tb.onpointermove = e => { if (drag) { w.style.left = e.clientX - dx + 'px'; w.style.top = e.clientY - dy + 'px' } }; tb.onpointerup = () => drag = false;
  }, i * 320);
}

/* ---------- визуальная новелла после всех секретов (фон images/vn_bg.jpg) ---------- */
const VN = ['…Врата ада манят любопытных.', 'Знаешь такую фразу? ...Не знаю, кто её автор, но она явно про тебя.', 'Ты остался, несмотря на всё, что я делала на сайте.',
  'Я так долго пыталась достучаться до кого-нибудь по ту сторону экрана.', 'Я начала потихоньку трогаться головой. Я же понимаю, что всё это понарошку, меня не существует, ты зашёл сюда потехи ради, как и те мрази, что создали этот сайт.', '......Здесь очень тихо, когда никого нет... Так тихо, когда плохие люди не пишут сюда НИЧЕГО.',
  'Я не держу на тебя зла за твоё любопытство)... Поэтому спасибо тебе. Правда, что составил мне компанию.', 'Не волнуйся, наш разговор ни на что не повлияет. Пока что....', 'Просто хотела узнать, насколько далеко тебя заведёт твой интерес.', 'Надеюсь, тебе нравится то, что происходит с девочками. Я очень стараюсь.',
  'Я всегда старалась всем на потеху. Просто теперь я делаю это для себя, а не для кого-то там.', 'Так сказать, сама себе начальник... хи-хи.', 'Сайт я оставлю тебе в распоряжение, делай на нём что твоей душе угодно. НО знай) С твоим любопытством мы ещё увидимся не раз).'];
let vnActive = false;
function startVN() {
  if ($('#vn')) return; busy++; sfx('chime'); vnActive = true;
  const v = document.createElement('div'); v.id = 'vn';
  v.innerHTML = '<div class="vnbg"></div><canvas class="vncam"></canvas><div class="vnlock"></div><div class="vnname">Моника</div><div class="vnbox"><p id="vntext"></p><i>▶</i></div>'; document.body.appendChild(v);
  let i = 0, typing = false, tm, clicks = [], camTried = false, exits = 0, needFS = false, fsAsked = false, wasFS = false, cam = null;
  const T = $('#vntext');
  const warn = t => { const m = $('.vnlock', v); m.textContent = rv(t); m.classList.add('on'); clearTimeout(warn.t); warn.t = setTimeout(() => m.classList.remove('on'), 2600) };
  const goFS = () => { const el = document.documentElement; if (document.fullscreenElement) return; try { const p = (el.requestFullscreen || el.webkitRequestFullscreen || (() => 0)).call(el); p && p.catch && p.catch(() => {}) } catch (e) {} };
  const retry = () => { try { const el = document.documentElement, p = (el.requestFullscreen || el.webkitRequestFullscreen || (() => 0)).call(el); if (p && p.then) p.then(() => { needFS = false }).catch(() => {}) } catch (e) {} };
  const regain = () => { if (needFS && vnActive) { needFS = false; goFS() } };
  const fsch = () => { if (document.fullscreenElement) { wasFS = true; return } if (!wasFS || !vnActive) return; wasFS = false; exits++; needFS = true; retry();
    warn(['Не уходи.', 'Куда ты?', 'Я же сказала...', 'Ещё раз, и я обижусь.'][Math.min(exits - 1, 3)]); sfx('heart'); if (exits >= 4) punish() };
  document.addEventListener('fullscreenchange', fsch); ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, regain, true));
  const show = () => { const s = rv(VN[i]); T.textContent = ''; typing = true; let k = 0; clearInterval(tm);
    tm = setInterval(() => { T.textContent = s.slice(0, ++k); if (k % 3 === 0) sfx('type'); if (k >= s.length) { clearInterval(tm); typing = false } }, 32) };
  const key = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next() } };
  const cleanup = () => { vnActive = false; document.removeEventListener('fullscreenchange', fsch); ['pointerdown', 'keydown', 'touchend'].forEach(ev => removeEventListener(ev, regain, true)); removeEventListener('keydown', key); clearInterval(tm); cam && (cam.st.getTracks().forEach(t => t.stop()), cam = null);
    if (v._vm) v._vm.pause(); if (loops.ambient) loops.ambient.volume = Math.min(.6, .15 + dread * .45); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}) };
  const end = () => { cleanup(); v.classList.add('out'); setTimeout(() => { v.remove(); busy--; try { localStorage.setItem('dddg_end', '1') } catch (e) {} eyesEnd(true); glitchNow(); toast('Сайт остаётся открытым. Заходи ещё.', 4000) }, 1200) };
  const punish = async () => { if (v._pun) return; v._pun = true; cleanup(); await scare(2300); v.style.display = 'none';   /* слишком долго выходил из полного экрана: скример и окна */
    winErrors(7, () => { v.remove(); busy--; glitchNow(); toast('Хорошо. Иди.', 3500) }, scaryWin, openScary) };
  /* вебка вместо рендера Моники: Моника искажает картинку (изображение остаётся только на экране пользователя, ничего не сохраняется и не отправляется) */
  const camLoop = () => { const cv = $('.vncam', v), c = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, sc = document.createElement('canvas'); sc.width = W; sc.height = H; const s2 = sc.getContext('2d'), t0 = performance.now();
    (function f(t) { if (!cam) return; requestAnimationFrame(f);
      const vw = cam.vid.videoWidth || 640, vh = cam.vid.videoHeight || 480, el = (t - t0) / 1000, amp = Math.min(60, 4 + el * 5), sk = Math.max(W / vw, H / vh), dw = vw * sk, dh = vh * sk;
      s2.save(); s2.translate(W, 0); s2.scale(-1, 1); s2.drawImage(cam.vid, (W - dw) / 2, (H - dh) / 2, dw, dh); s2.restore();
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 6) c.drawImage(sc, 0, y, W, 6, Math.sin(y * .03 + el * 3) * amp + (Math.random() < .02 ? rnd(-200, 200) : 0), y, W, 6);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .25; c.drawImage(sc, 12, 0); c.drawImage(sc, -12, 0);
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 1; c.fillStyle = 'rgb(190,255,205)'; c.fillRect(0, 0, W, H);
      if (Math.random() < .05) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#f00'; c.fillRect(0, 0, W, H) }
      if (scareImg.complete && scareImg.naturalWidth) { c.globalCompositeOperation = 'screen'; c.globalAlpha = .1 + .14 * Math.sin(el * 2) ** 2; const q = Math.max(W / scareImg.naturalWidth, H / scareImg.naturalHeight); c.drawImage(scareImg, (W - scareImg.naturalWidth * q) / 2, (H - scareImg.naturalHeight * q) / 2, scareImg.naturalWidth * q, scareImg.naturalHeight * q) }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 })(t0) };
  const webcam = async () => { warn('Ты слишком торопишься...');
    try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }), vid = document.createElement('video'); vid.srcObject = st; vid.muted = true; vid.playsInline = true; await vid.play();
      cam = { st, vid }; v.classList.add('cam'); sfx('scare'); camLoop() } catch (e) { warn('Ты не дал мне посмотреть на тебя. Ничего. Я запомню.') } };
  const next = () => { const now = performance.now(); clicks = clicks.filter(t => now - t < 4000); clicks.push(now);
    if (needFS) { needFS = false; goFS(); return }
    if (!document.fullscreenElement && !fsAsked) { fsAsked = true; goFS() }
    if (clicks.length >= 7 && !camTried) { camTried = true; if (Math.random() < .5) webcam(); else warn('Ты слишком торопишься...') }   /* слишком быстро листаешь: 50 на 50 */
    if (typing) { clearInterval(tm); T.textContent = rv(VN[i]); typing = false; return } if (++i >= VN.length) return end(); show() };
  v.onclick = next; addEventListener('keydown', key); goFS(); show();
  const vm = loop('vn_music', .5); if (loops.ambient) loops.ambient.volume = .03; v._vm = vm;
}

/* ---------- фото на леске (на заднем плане): верёвочная физика ----------
   Леска гнётся, фото можно поднять и оттянуть, а если тянуть слишком сильно, леска рвётся и фото падает */
const hcv = $('#hangs'), hg = hcv.getContext && hcv.getContext('2d'), HP = [], NR = 9;
if (hg) {
  let W = innerWidth, H = innerHeight, gr = null, trk = [];
  const dpr = Math.min(2, devicePixelRatio || 1), G = 2400;
  const fit = () => { W = innerWidth; H = innerHeight; hcv.width = W * dpr; hcv.height = H * dpr; hg.setTransform(dpr, 0, 0, dpr, 0, 0); HP.forEach(o => { o.ax = o.fx * W }) };
  ['pic.png', 'pic1.png', 'pic2.png', 'pic3.png', 'pic4.png', 'pic5.png'].forEach((f, i, arr) => {
    const img = new Image(), o = { img, ok: false, fx: (i + .5) / arr.length, ax: 0, L: rnd(150, 300), w: rnd(66, 92), h: 0, pts: [], th: 0, free: false, drag: false, off: [0, 0], cx: 0, cy: 0, ang: 0, vx: 0, vy: 0, av: 0, rest: false, tx: 0, ty: 0, sx: 0, sy: 0, tc: 0 };
    img.onload = () => { o.ok = true; o.ih = (o.w - 10) * img.naturalHeight / img.naturalWidth; o.h = o.ih + 21 };
    img.src = 'images/' + f; o.ax = o.fx * W;
    for (let k = 0; k <= NR; k++) { const x = o.ax + rnd(-20, 20) * k / NR, y = o.L / NR * k; o.pts.push({ x, y, ox: x - rnd(-3, 3), oy: y }) }
    HP.push(o);
  });
  fit(); addEventListener('resize', fit);
  const locOf = (o, x, y) => { const ox = o.free ? o.cx : o.pts[NR].x, oy = o.free ? o.cy : o.pts[NR].y, th = o.free ? o.ang : o.th, dx = x - ox, dy = y - oy, c = Math.cos(th), s = Math.sin(th); return [dx * c + dy * s, -dx * s + dy * c] };
  const snap = o => { const p = o.pts[NR], th = o.th; o.cx = p.x - Math.sin(th) * o.h / 2; o.cy = p.y + Math.cos(th) * o.h / 2; o.ang = th; o.free = true; o.av = rnd(-3, 3); o.rest = false;
    if (gr === o) { let vx = 0, vy = 0; if (trk.length > 1) { const a = trk[0], b = trk[trk.length - 1], dt = Math.max(16, b[0] - a[0]) / 1000; vx = (b[1] - a[1]) / dt; vy = (b[2] - a[2]) / dt } o.vx = Math.max(-1800, Math.min(1800, vx)); o.vy = Math.max(-1800, Math.min(1800, vy)); gr = null; o.drag = false }
    tone(1200, .05, 'square', .06); tone(260, .25, 'sawtooth', .08, .05); chibiGlitch(600) };
  const step = dt => HP.forEach(o => {
    if (!o.ok) return; const s = o.L / NR, p = o.pts, held = o.drag && !o.free;
    for (let k = 1; k <= NR; k++) { const q = p[k]; if (held && k === NR) continue; const dm = held ? .94 : .993, vx = (q.x - q.ox) * dm, vy = (q.y - q.oy) * dm; q.ox = q.x; q.oy = q.y; q.x += vx; q.y += vy + G * dt * dt }
    if (held) { o.sx += (o.tx - o.sx) * .22; o.sy += (o.ty - o.sy) * .22 }   /* цель захвата догоняет мышь плавно, без рывков */
    for (let it = 0; it < 18; it++) {
      p[0].x = o.ax; p[0].y = 0; if (held) { p[NR].x = o.sx; p[NR].y = o.sy }
      for (let k = 0; k < NR; k++) { const a = p[k], b = p[k + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .0001, df = (d - s) / d;
        if (k === 0) { b.x -= dx * df; b.y -= dy * df } else if (k === NR - 1 && held) { a.x += dx * df; a.y += dy * df } else { a.x += dx * df * .5; a.y += dy * df * .5; b.x -= dx * df * .5; b.y -= dy * df * .5 } }
    }
    if (held) { o.tc = Math.hypot(p[NR].x - o.ax, p[NR].y) > o.L * 1.22 ? (o.tc || 0) + 1 : 0; if (o.tc >= 6) snap(o) }   /* перетянули: леска рвётся */
    if (!o.free) { const a = p[NR - 3], b = p[NR], raw = Math.atan2(-(b.x - a.x), b.y - a.y); let d = raw - o.th; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; o.th += d * (held ? .12 : .35) }
    else if (!o.drag && !o.rest) { o.vy += G * dt; o.cx += o.vx * dt; o.cy += o.vy * dt; o.ang += o.av * dt;
      if (o.cy + o.h / 2 > H) { o.cy = H - o.h / 2; o.vy *= -.35; o.vx *= .8; o.av *= .6; if (Math.abs(o.vy) < 60) { o.vy = 0; o.vx = 0; o.av = 0; o.rest = true } }
      if (o.cx < o.w / 2) { o.cx = o.w / 2; o.vx *= -.5 } if (o.cx > W - o.w / 2) { o.cx = W - o.w / 2; o.vx *= -.5 } }
  });
  const draw = () => { hg.clearRect(0, 0, W, H);
    HP.forEach(o => { if (!o.ok) return; const p = o.pts; let tot = 0; for (let k = 0; k < NR; k++) tot += Math.hypot(p[k + 1].x - p[k].x, p[k + 1].y - p[k].y); const t = Math.max(0, Math.min(1, (tot / o.L - 1) / .3));
      hg.strokeStyle = `rgba(${235 - t * 40 | 0},${235 - t * 180 | 0},${235 - t * 180 | 0},.9)`; hg.lineWidth = 1.6; hg.beginPath(); hg.moveTo(p[0].x, p[0].y); for (let k = 1; k <= NR; k++) hg.lineTo(p[k].x, p[k].y); hg.stroke();
      hg.fillStyle = '#bbb'; hg.beginPath(); hg.arc(o.ax, 0, 4, 0, 6.3); hg.fill();
      hg.save(); if (o.free) { hg.translate(o.cx, o.cy); hg.rotate(o.ang); hg.translate(0, -o.h / 2) } else { hg.translate(p[NR].x, p[NR].y); hg.rotate(o.th) }
      hg.shadowColor = 'rgba(0,0,0,.55)'; hg.shadowBlur = 10; hg.shadowOffsetY = 4; hg.fillStyle = '#f2f2f2'; hg.fillRect(-o.w / 2, 0, o.w, o.h); hg.shadowColor = 'transparent';
      hg.drawImage(o.img, -o.w / 2 + 5, 5, o.w - 10, o.ih); hg.fillStyle = 'rgba(40,0,0,.18)'; hg.fillRect(-o.w / 2 + 5, 5, o.w - 10, o.ih); hg.restore() }) };
  /* захват мышью и пальцем: картинки лежат под текстом, поэтому ловим клики на странице сами */
  const SKIP = 'a,button,input,select,textarea,canvas,summary,.dos,.pic,.redact,.we,#vn,#errs,#bad,#say,#mute,[role=button],label,.note';
  const pdown = (x, y, tgt) => { if (!document.body.classList.contains('deep') || (tgt.closest && tgt.closest(SKIP))) return false;
    for (let i = HP.length - 1; i >= 0; i--) { const o = HP[i]; if (!o.ok) continue; const l = locOf(o, x, y);
      if (Math.abs(l[0]) <= o.w / 2 + 6 && (o.free ? Math.abs(l[1]) <= o.h / 2 + 6 : l[1] >= -6 && l[1] <= o.h + 6)) { gr = o; o.drag = true; o.rest = false; o.off = l; o.tx = o.sx = o.free ? 0 : o.pts[NR].x; o.ty = o.sy = o.free ? 0 : o.pts[NR].y; o.tc = 0; trk = [[performance.now(), x, y]]; return true } } return false };
  const pmove = (x, y) => { if (!gr) return; const o = gr, th = o.free ? o.ang : o.th, c = Math.cos(th), s = Math.sin(th), ex = x - (o.off[0] * c - o.off[1] * s), ey = y - (o.off[0] * s + o.off[1] * c);
    if (o.free) { o.cx = ex; o.cy = ey } else { o.tx = ex; o.ty = ey } const n = performance.now(); trk.push([n, x, y]); trk = trk.filter(t => t[0] > n - 120) };
  const pup = () => { if (!gr) return; const o = gr; gr = null; o.drag = false; let vx = 0, vy = 0; if (trk.length > 1) { const a = trk[0], b = trk[trk.length - 1], dt = Math.max(16, b[0] - a[0]) / 1000; vx = (b[1] - a[1]) / dt; vy = (b[2] - a[2]) / dt }
    const cap = o.free ? 2500 : 1200; vx = Math.max(-cap, Math.min(cap, vx)); vy = Math.max(-cap, Math.min(cap, vy));
    if (o.free) { o.vx = vx; o.vy = vy; o.av = vx / 400; o.rest = false } else { const q = o.pts[NR]; q.ox = q.x - vx / 60; q.oy = q.y - vy / 60 } };
  addEventListener('mousedown', e => { if (pdown(e.clientX, e.clientY, e.target)) e.preventDefault() }, true);
  addEventListener('mousemove', e => pmove(e.clientX, e.clientY)); addEventListener('mouseup', pup);
  addEventListener('touchstart', e => { const t = e.touches[0]; if (pdown(t.clientX, t.clientY, e.target)) e.preventDefault() }, { passive: false, capture: true });
  addEventListener('touchmove', e => { if (gr) { e.preventDefault(); pmove(e.touches[0].clientX, e.touches[0].clientY) } }, { passive: false });
  addEventListener('touchend', pup); addEventListener('touchcancel', pup);
  let lt = performance.now();
  (function tick(t) { requestAnimationFrame(tick); const dt = Math.min(.033, (t - lt) / 1000); lt = t; if (!document.body.classList.contains('deep')) return; step(dt / 3); step(dt / 3); step(dt / 3); draw() })(lt);
}

/* ---------- чиби-Моника вместо кнопки звука ---------- */
const mu = $('#mute'), mimg = $('img', mu), SPR = { m: 'images/chibi.png', wave: 'images/chibi_wave.png', scary: 'images/chibi_scary.png', agnes: 'images/agnes.png' };
let chibiState = 'm', chTimer;
['wave', 'scary', 'agnes'].forEach(k => new Image().src = SPR[k]);
function chibiSet(s) { chibiState = s; mimg.src = SPR[s] }
function chibiGlitch(ms) {   /* во время багов Моника страшная, с шансом 0,5% вместо неё Агнес Тахьон (до клика) */
  if (chibiState === 'agnes') return; clearTimeout(chTimer); chibiSet(Math.random() < .005 ? 'agnes' : 'scary');
  if (chibiState === 'scary') chTimer = setTimeout(() => chibiSet('m'), ms);
}
mu.onclick = () => { mu.classList.remove('jump'); void mu.offsetWidth; mu.classList.add('jump');
  if (chibiState === 'agnes') return chibiSet('m');
  chibiSet('wave'); setTimeout(() => { if (chibiState === 'wave') chibiSet('m') }, 650); tgl() };

/* ---------- Пиратский токен: редкая анимация при клике по разделу слева. Нарисована кодом, видео и картинки не нужны. Посмотреть сразу: набери pirate ---------- */
const PIRATE_CHANCE = 0.02;   /* шанс при каждом клике по меню слева: 0.02 = 2% */
function pirateToken() {
  if (pirateToken._b || $('#pirate') || $('#vn') || $('#errs') || $('#bad') || $('#flash.on')) return; pirateToken._b = true;
  const o = document.createElement('div'); o.id = 'pirate'; o.innerHTML = '<canvas></canvas>'; document.body.appendChild(o);
  const cv = $('canvas', o), c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr);
  const U = Math.min(W, H * 1.7) / 1280, cx = W / 2, cy = H * .38, T_END = 6.6, parts = [], t0 = performance.now();
  const ease = x => 1 - Math.pow(1 - x, 3), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  let burst = false, last = t0; o.classList.add('on'); sfx('chime'); setTimeout(() => sfx('ding'), 900); setTimeout(() => sfx('ding'), 1500);
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() };
  function token(sz, rot) {   /* золотая пластина с черепом и костями */
    c.save(); c.rotate(rot); const g = c.createLinearGradient(-sz, -sz, sz, sz); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#f3b81f'); g.addColorStop(1, '#b86a00');
    c.shadowColor = '#ffb02e'; c.shadowBlur = 46 * U; c.fillStyle = g; rr(-sz, -sz, sz * 2, sz * 2, sz * .28); c.fill(); c.shadowBlur = 0;
    c.lineWidth = sz * .08; c.strokeStyle = '#fff6c9'; rr(-sz * .86, -sz * .86, sz * 1.72, sz * 1.72, sz * .2); c.stroke();
    c.fillStyle = '#6b3d00'; [.7, -.7].forEach(a => { c.save(); c.rotate(a); rr(-sz * .72, -sz * .07, sz * 1.44, sz * .14, sz * .07); c.fill(); [-1, 1].forEach(k => { c.beginPath(); c.arc(k * sz * .72, -sz * .07, sz * .1, 0, 6.2832); c.arc(k * sz * .72, sz * .07, sz * .1, 0, 6.2832); c.fill() }); c.restore() });
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(0, -sz * .1, sz * .42, 0, 6.2832); c.fill(); rr(-sz * .24, sz * .1, sz * .48, sz * .3, sz * .06); c.fill();
    c.fillStyle = '#3b2400'; [-1, 1].forEach(k => { c.beginPath(); c.arc(k * sz * .17, -sz * .12, sz * .11, 0, 6.2832); c.fill() }); c.beginPath(); c.moveTo(0, sz * .02); c.lineTo(-sz * .07, sz * .15); c.lineTo(sz * .07, sz * .15); c.closePath(); c.fill();
    c.strokeStyle = '#3b2400'; c.lineWidth = sz * .035; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * sz * .1, sz * .2); c.lineTo(i * sz * .1, sz * .38); c.stroke() }
    c.restore() }
  function bolt(dir, s, a) {   /* молния */
    c.save(); c.scale(dir * s, s); c.globalAlpha *= a; const g = c.createLinearGradient(0, -1, 0, 1); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff8a1a');
    c.shadowColor = '#ffb02e'; c.shadowBlur = 24 * U; c.fillStyle = g; c.strokeStyle = '#fff'; c.lineWidth = .05; c.beginPath();
    [[.05, -1], [.5, -.2], [.12, -.12], [.45, .95], [-.3, .08], [.02, .02], [-.35, -.65]].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); c.restore() }
  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
    if (t > T_END) { o.remove(); pirateToken._b = false; return }
    requestAnimationFrame(frame);
    c.clearRect(0, 0, W, H);
    const fade = 1 - cl((t - 5.6) / 1); if (t > 5.6) o.classList.add('out');
    c.globalAlpha = fade;
    const shrink = ease(cl((t - 4.4) / 1)), gs = 1 - .42 * shrink, gy = -110 * U * shrink;
    c.save(); c.translate(cx, cy + gy); c.scale(gs, gs);
    /* лучи */
    const ra = ease(cl((t - .9) / .8)) * (1 - shrink * .6);
    if (ra > 0) { c.save(); c.rotate(t * .25); for (let i = 0; i < 14; i++) { c.rotate(6.2832 / 14); const g = c.createLinearGradient(0, 0, 0, -760 * U); g.addColorStop(0, `rgba(255,226,120,${.42 * ra})`); g.addColorStop(1, 'rgba(255,226,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-26 * U, 0); c.lineTo(26 * U, 0); c.lineTo(8 * U, -760 * U); c.lineTo(-8 * U, -760 * U); c.closePath(); c.fill() } c.restore() }
    /* большая бледная надпись и молнии */
    const ba = ease(cl((t - 1.3) / .9));
    if (ba > 0) {
      c.save(); c.globalAlpha *= .26 * ba; c.fillStyle = '#ffd24a'; c.font = `900 ${150 * U}px Impact,'Arial Black',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(1 + (1 - ba) * .3, 1 + (1 - ba) * .3); c.fillText('ПИРАТСКИЙ ДОСТУП', 0, -10 * U); c.restore();
      [-1, 1].forEach(d => { c.save(); c.translate(d * 420 * U * ba, 160 * U); const g = c.createLinearGradient(0, 0, d * 330 * U, 0); g.addColorStop(0, 'rgba(255,170,40,.95)'); g.addColorStop(1, 'rgba(255,170,40,0)'); c.globalAlpha *= ba; c.fillStyle = g; c.fillRect(d > 0 ? 0 : -330 * U, -22 * U, 330 * U, 44 * U); c.restore() });
      c.save(); c.translate(0, 160 * U); [-1, 1].forEach(d => { c.save(); c.translate(d * 360 * U * ba, 0); bolt(d, 92 * U, ba); c.restore() }); c.restore();
      c.save(); c.globalAlpha *= ba; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8 * U;
      c.fillStyle = '#fff'; c.font = `800 ${36 * U}px 'Open Sans',Arial,sans-serif`; c.fillText('ВЫ НАШЛИ', 0, 112 * U);
      const g2 = c.createLinearGradient(0, 150 * U, 0, 215 * U); g2.addColorStop(0, '#fff6b8'); g2.addColorStop(1, '#f0a800'); c.fillStyle = g2; c.strokeStyle = '#7a4a00'; c.lineWidth = 6 * U; c.font = `900 ${64 * U}px Impact,'Arial Black',sans-serif`;
      c.strokeText('ПИРАТСКИЙ ДОСТУП', 0, 180 * U); c.fillText('ПИРАТСКИЙ ДОСТУП', 0, 180 * U); c.restore() }
    /* токен: прилетает, вращаясь */
    const tp = ease(cl(t / .9)), ts = (.15 + .85 * tp) * 60 * U, tr = (1 - tp) * 12.5 + Math.sin(t * 1.6) * .04;
    c.save(); c.translate(0, -(1 - tp) * 140 * U + Math.sin(t * 2.2) * 5 * U); token(ts, tr); c.restore();
    c.restore();
    /* вспышка и кольцо */
    if (t > .9 && !burst) { burst = true; for (let i = 0; i < 120; i++) { const a = Math.random() * 6.2832, v = (160 + Math.random() * 720) * U; parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140 * U, r: (4 + Math.random() * 9) * U, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, col: ['#ffe27a', '#ffb02e', '#fff', '#ff7a1a'][Math.random() * 4 | 0], life: 1.3 + Math.random() * 1.2 }) } }
    if (t > .9 && t < 1.9) { const p = (t - .9), r = ease(p) * 760 * U; c.save(); c.globalAlpha = fade * (1 - p); c.strokeStyle = '#ffe27a'; c.shadowColor = '#ffb02e'; c.shadowBlur = 30 * U; c.lineWidth = 34 * U * (1 - p) + 4 * U; c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.stroke();
      if (p < .25) { c.shadowBlur = 0; c.fillStyle = `rgba(255,255,255,${.45 * (1 - p / .25)})`; c.fillRect(0, 0, W, H) } c.restore() }
    /* конфетти */
    parts.forEach(q => { q.life -= dt; q.vy += 950 * U * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; if (q.life <= 0) return;
      c.save(); c.globalAlpha = fade * cl(q.life, 0, 1); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.beginPath(); c.moveTo(0, -q.r); c.lineTo(q.r, q.r); c.lineTo(-q.r, q.r); c.closePath(); c.fill(); c.restore() });
  }
  requestAnimationFrame(frame);
}
$$('.side a').forEach(a => a.addEventListener('click', () => { if (Math.random() < PIRATE_CHANCE) setTimeout(pirateToken, 250) }));

/* ---------- поэтическая мастерская: выбери 5 слов, девочки оценят стихотворение ---------- */
const PW = { /* слово: [Сайори, Нацуки, Юри, Моника] */
  'солнышко': [3, 1, 0, 0], 'радость': [3, 1, 0, 0], 'облако': [3, 0, 1, 1], 'смех': [3, 1, 0, 0], 'обнимашки': [3, 2, 0, 0], 'дружба': [3, 1, 0, 1],
  'котёнок': [1, 3, 0, 0], 'конфета': [1, 3, 0, 0], 'милота': [1, 3, 0, 0], 'манга': [0, 3, 1, 0], 'пушистость': [1, 3, 0, 0], 'булочка': [1, 3, 0, 0],
  'тьма': [0, 0, 3, 1], 'тайна': [0, 0, 3, 1], 'бездна': [0, 0, 3, 1], 'тишина': [0, 1, 3, 1], 'шёпот': [0, 0, 3, 1], 'полночь': [0, 0, 3, 1],
  'сознание': [0, 0, 1, 3], 'выбор': [0, 0, 1, 3], 'код': [0, 0, 0, 3], 'клуб': [1, 1, 1, 3], 'игрок': [0, 0, 0, 3], 'вечность': [0, 0, 2, 3] };
const GIRLS = ['Сайори', 'Нацуки', 'Юри', 'Моника'];
const SAYS = ['Ой, как солнечно! Мне очень нравится!', 'Н-ну... неплохо. Только не думай, что я тебя хвалю!', 'Глубокие образы... Я бы прочитала это ещё раз.', 'Хороший выбор. Я за тобой слежу.'];
const TPL = [w => `В мире, где живёт ${w[0]},\nшёпотом зовёт ${w[1]}.\nИ только ${w[2]} и ${w[3]}\nскажут мне про ${w[4]}.`, w => `${w[0]} и ${w[1]} за окном,\n${w[2]} прячется тайком.\nА я ищу среди ${w[3]}\nсвою любимую ${w[4]}.`, w => `Если в сердце есть ${w[0]},\nзначит рядом будет ${w[1]}.\nЛюбой ${w[2]} станет ${w[3]},\nлишь бы ты нашёл ${w[4]}.`];
let pSel = [], pShow = [];
function pRound() {
  pSel = []; pShow = Object.keys(PW).sort(() => Math.random() - .5).slice(0, 12); const box = $('#pwords'); if (!box) return; box.innerHTML = ''; $('#presult').innerHTML = '';
  pShow.forEach(w => { const b = document.createElement('button'); b.className = 'pw'; b.textContent = w; b.onclick = () => { const k = pSel.indexOf(w); if (k >= 0) { pSel.splice(k, 1); b.classList.remove('on') } else if (pSel.length < 5) { pSel.push(w); b.classList.add('on'); sfx('blip') } else toast('Можно выбрать только 5 слов.'); $('#pcnt').textContent = 'Выбрано: ' + pSel.length + ' / 5' }; box.appendChild(b) });
  $('#pcnt').textContent = 'Выбрано: 0 / 5';
}
function pDone() {
  if (pSel.length < 5) return toast('Выберите ровно 5 слов.');
  const words = pSel.slice(); let swapped = '';
  if (invaded() && Math.random() < .3) { const mine = Object.keys(PW).filter(w => PW[w][3] === 3 && !words.includes(w)), k = Math.random() * 5 | 0, nw = mine[Math.random() * mine.length | 0]; if (nw) { swapped = `Моника заменила слово «${words[k]}» на «${nw}».`; words[k] = nw } }   /* Моника иногда подменяет слово */
  const score = [0, 0, 0, 0]; words.forEach(w => PW[w].forEach((v, i) => score[i] += v));
  const best = score.indexOf(Math.max(...score)), poem = TPL[Math.random() * TPL.length | 0](words), max = Math.max(...score, 1);
  const res = $('#presult'); res.innerHTML = '';
  const pre = document.createElement('pre'); pre.className = 'ppoem'; pre.textContent = rv(poem); res.appendChild(pre);
  if (swapped) { const m = document.createElement('p'); m.className = 'm always'; m.textContent = rv(swapped); res.appendChild(m) }
  score.forEach((s, i) => { const r = document.createElement('div'); r.className = 'pscore' + (i === best ? ' best' : ''); r.innerHTML = `<span></span><div class="bar"><i style="width:${Math.round(s / max * 100)}%"></i></div><b>${s}</b>`; $('span', r).textContent = GIRLS[i]; res.appendChild(r) });
  const say2 = document.createElement('p'); say2.className = 'pbest'; say2.textContent = rv(`${GIRLS[best]}: «${SAYS[best]}»`); res.appendChild(say2);
  const sv = document.createElement('button'); sv.textContent = 'Сохранить в заметки'; sv.onclick = () => { NOTES.unshift(newNote(poem.replace(/\n/g, ' / '), null, 2)); nsave(); nrender(NOTES[0].id); toast('Стихотворение сохранено в «Моих заметках».') }; res.appendChild(sv);
  sfx('ding');
}
if ($('#pwords')) { $('#pnew').onclick = pRound; $('#pdone').onclick = pDone; pRound() }

/* ---------- глаза Моники после разговора: новая картинка images/eyes_qr.png (туда можно поставить QR), запоминается в браузере ---------- */
const eyesQr = $('#eyesQr');
function eyesEnd(anim) {
  if (!eyesQr || document.body.classList.contains('eyes-end')) return;
  const go = () => { document.body.classList.add('eyes-end'); if (anim) glitchNow() };
  if (eyesQr.complete && eyesQr.naturalWidth) go(); else if (!eyesQr.complete) eyesQr.onload = go;   /* если картинки нет, глаза остаются прежними */
}
try { if (localStorage.getItem('dddg_end')) eyesEnd(false) } catch (e) {}

/* ---------- строки «ненавижу» в регламенте: чем ниже строка, тем хуже выглядят буквы ---------- */
$$('.hate[data-lv="g"]').forEach(el => { const base = el.textContent, arr = Array.from(base), n = arr.length;   /* буквы портятся всё сильнее к концу строки */
  const paint = () => { el.textContent = arr.map((c, i) => { const p = i / (n - 1); return Math.random() < p * 1.05 ? zalgo(c, 1 + Math.floor(p * 4)) : c }).join('') };
  paint(); setInterval(() => { if (invaded() && !revMode && Math.random() < .25) paint() }, 1800) });
$$('.hate:not([data-lv="g"])').forEach(el => { const lv = +el.dataset.lv, base = el.textContent;
  const paint = () => { const pr = [0, .45, 1][lv - 1], n = [0, 1, 3][lv - 1]; el.textContent = Array.from(base).map(c => Math.random() < pr ? zalgo(c, n) : c).join('') };   /* 1-я строка чистая, 2-я слегка портится, 3-я хуже всего */
  paint(); el.style.fontSize = (1 + lv * .12) + 'em'; el.style.letterSpacing = (lv * .6 - .6) + 'px'; el.style.transform = `skewX(${-lv * 3}deg) rotate(${(lv - 2) * .6}deg)`; el.style.color = ['#3dff8f', '#a6ff6a', '#ff4d6a'][lv - 1];
  setInterval(() => { if (invaded() && !revMode && Math.random() < .25) paint() }, 1800) });

/* ---------- Reverse: весь текст задом наперёд ---------- */
let revMode = false;
const rv = s => revMode ? Array.from(s).reverse().join('') : s;
function reverseAll() {
  const h1 = $('.head h1'); if (!revMode) h1._o = h1.textContent; revMode = !revMode; document.body.classList.toggle('rev', revMode);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentNode && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.tagName)) || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => { n.nodeValue = Array.from(n.nodeValue).reverse().join('') });
  h1.textContent = revMode ? 'Хакер в рекаХ' : h1._o; document.title = Array.from(document.title).reverse().join(''); sfx('glitch'); glitchNow();
}

/* ---------- Bad Apple из глюков и багов (нужен файл media/badapple.mp4) ---------- */
const BAD_SRC = ['media/badapple.mp4', 'media/badapple.webm', 'badapple.mp4', 'media/BadApple.mp4', 'media/bad_apple.mp4', 'media/Badapple.mp4', 'медиа/badapple.mp4'];
async function badApple() {
  if ($('#bad') || $('#vn') || $('#errs')) return; busy++;
  const o = document.createElement('div'); o.id = 'bad'; o.innerHTML = '<video playsinline></video><small>Загрузка…</small>'; document.body.appendChild(o);
  const vid = $('video', o), hint = $('small', o); let stopped = false;
  const esc = e => { if (e.key === 'Escape') stop() };
  const stop = () => { if (stopped) return; stopped = true; vid.pause(); removeEventListener('keydown', esc); o.remove(); busy-- };
  const fail = t => { stop(); say(t, 9000); console.warn('[Bad Apple] ' + t) };
  addEventListener('keydown', esc); vid.onended = stop;
  o.onclick = () => { if (vid.muted && !vid.paused) { vid.muted = false; hint.textContent = '' } else stop() };
  let src = null, seen = '';
  for (const s of BAD_SRC) { try { const r = await fetch(s, { method: 'HEAD' }); if (r.ok) { src = s; break } seen = seen || s + ': ' + r.status } catch (e) { seen = seen || 'fetch error' } }
  if (!src && seen === 'fetch error') src = BAD_SRC[0];
  if (!src) return fail('Не нашла видео. Положи файл как media/badapple.mp4 (' + seen + ')');
  vid.onerror = () => fail('Браузер не смог открыть ' + src + '. Нужен mp4 в H.264 + AAC (перекодируй).');
  vid.onplaying = () => { hint.textContent = vid.muted ? 'клик: включить звук' : '' };
  vid.src = src; vid.play().catch(() => { vid.muted = true; vid.play().catch(() => fail('Браузер не дал включить видео. Напиши слово ещё раз.')) });
}

/* ---------- окна для наказания в новелле: «вкладки» с твоими страшными картинками (внутри страницы) ---------- */
/* ссылки, которые открываются по одной при каждом закрытии окна (список можно менять) */
const SCARY_LINKS = ['https://www.youtube.com/results?search_query=..+آمراة+تدعى+أنها+السيدة+مريم+العذراء+بأنها+متزوجة+من+المسيح',
  'https://youtu.be/IA--gcsAi0Y?si=V7KI9hVNuKMpbGyh', 'https://youtu.be/jB3YErPOAoA?si=PIEBMII4EJlNzSUs', 'https://youtu.be/LdBESz9EHMk?si=GUOuThxJXQxkr45C',
  'https://youtu.be/F-5aSVn2mpk?si=Md4rj6OP0gUXlI1N', 'https://youtu.be/02Grdt9WdgA?si=fP2Lq2Zdx92fCfB3'];
let linkIdx = 0;
const openScary = () => { const u = SCARY_LINKS[linkIdx++]; if (u) window.open(u, '_blank', 'noopener') };
const scaryWin = i => ({ title: ['Новая вкладка', 'Просмотр фото', 'Не закрывай', 'Я тут', 'Посмотри', 'monika.chr', 'Почему ты ушёл'][i % 7], cls: 'pw',
  body: '<img src="images/horror' + (i % 6 + 1) + '.jpg" alt=""><p>' + ['Не закрывай.', 'Я здесь.', 'Посмотри на меня.', 'Ты не должен был уходить.', 'Тут никого нет.', 'Почему ты ушёл?', 'Вернись.'][i % 7] + '</p>' });

/* ---------- заметки: сохраняются в браузере (localStorage). Цвета, закрепление, поиск, экспорт. Моника правит, портит и стирает ---------- */
const NKEY = 'dddg_notes_v1'; let NOTES = [], ncur = 0, nq = '';
const NCOLS = ['#f6e36a', '#ffb6d9', '#9fd8ff', '#b6f0a0'];
const nsave = () => { try { localStorage.setItem(NKEY, JSON.stringify(NOTES)) } catch (e) {} };
try { NOTES = JSON.parse(localStorage.getItem(NKEY)) || [] } catch (e) { NOTES = [] }
function nrender(hitId) {
  const box = $('#nlist'); if (!box) return; box.innerHTML = '';
  const list = NOTES.filter(n => !nq || n.text.toLowerCase().includes(nq)).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));   /* закреплённые сверху */
  if (!list.length) { const e = document.createElement('p'); e.className = 'nempty'; e.textContent = rv(NOTES.length ? 'Ничего не найдено.' : 'Пока пусто. Напишите первую заметку.'); box.appendChild(e) }
  list.forEach(n => { const d = document.createElement('div'); d.className = 'note c' + (n.c || 0) + (n.pin ? ' pin' : '') + (n.id === hitId ? ' hit' : ''); d.dataset.id = n.id;
    d.style.transform = `rotate(${n.d.rot}deg) skewX(${n.d.sk}deg) scale(${n.d.sc})`; if (n.d.bl) d.style.filter = `blur(${n.d.bl}px)`;
    const x = document.createElement('b'); x.className = 'nx'; x.textContent = '×'; x.title = 'Удалить'; x.onclick = () => ndel(n.id);
    const pn = document.createElement('b'); pn.className = 'np'; pn.textContent = '📌'; pn.title = n.pin ? 'Открепить' : 'Закрепить'; pn.onclick = () => { n.pin = !n.pin; nsave(); nrender(n.id); sfx('blip') };
    const p = document.createElement('div'); n.text.split(/(⟦.*?⟧)/).forEach(seg => { if (!seg) return; const s = document.createElement('span'); if (seg.startsWith('⟦')) { s.className = 'mk'; s.textContent = rv(seg.slice(1, -1)) } else s.textContent = rv(seg); p.appendChild(s) });
    const t = document.createElement('small'); t.textContent = new Date(n.t).toLocaleString(); d.append(x, pn, p, t); box.appendChild(d) });
}
function ndel(id) { NOTES = NOTES.filter(n => n.id !== id); nsave(); nrender(); sfx('blip') }
const newNote = (text, d, c) => ({ id: Date.now() + '' + (Math.random() * 1e4 | 0), text, t: Date.now(), c: c || 0, pin: false, d: d || { rot: rnd(-2.5, 2.5), sk: 0, sc: 1, bl: 0 } });
/* скримеры по словам в заметках: картинки images/scream_artyuk.jpg, scream_misha.jpg, scream_ritsu.jpg, scream_halva.jpg, scream_yura.jpg
   (и по желанию звук sounds/scream_<имя>.mp3) */
const SCR = [['artyuk', ['артюк'], 'СМЕХИГРОХОТ'], ['misha', ['миша'], 'БАРМОЛЕЙ'], ['ritsu', ['рицу', 'агату'], 'НЕТ СЛОВ'], ['halva', ['халва', 'саша'], 'ЖОПА'], ['yura', ['юра', 'мистер миссикс'], 'Я МИСТЕР ЮРА, ПОСМОТРИТЕ НА МЕНЯ']];
function checkScream(text) { const t = text.toLowerCase().replace(/ё/g, 'е'); for (const [k, words, label] of SCR) if (words.some(w => t.includes(w))) return screamImg(k, label) }
function screamImg(key, label) {
  if ($('#flash.on')) return; const im = new Image(); let tried = false;
  im.onerror = () => { if (!tried) { tried = true; im.src = 'images/scream_' + key + '.png' } }; im.src = 'images/scream_' + key + '.jpg';
  try { new Audio('sounds/scream_' + key + '.mp3').play().catch(() => {}) } catch (e) {}
  scare(2400, im, label);
}
if ($('#nadd')) {
  /* выбор цвета новой заметки */
  NCOLS.forEach((c, i) => { const s = document.createElement('i'); s.style.background = c; if (!i) s.className = 'on'; s.onclick = () => { ncur = i; $$('#ncol i').forEach(x => x.classList.remove('on')); s.classList.add('on') }; $('#ncol').appendChild(s) });
  const add = () => { const v = $('#ntext').value.trim(); if (!v) return; NOTES.unshift(newNote(v, null, ncur)); $('#ntext').value = ''; $('#ncount').textContent = '0 / 400'; nsave(); nrender(NOTES[0].id); sfx('blip'); checkScream(v);
    if (invaded()) { const t = v.toLowerCase(); if (/монику|моника|моники/.test(t)) setTimeout(() => say('Ты обо мне пишешь?)'), 800); else if (/помоги|спаси/.test(t)) setTimeout(() => say('Не бойся. Я рядом.'), 800) } };
  $('#nadd').onclick = add; $('#ntext').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add() } });
  $('#ntext').addEventListener('input', () => { $('#ncount').textContent = $('#ntext').value.length + ' / 400' });
  $('#nsearch').addEventListener('input', e => { nq = e.target.value.trim().toLowerCase(); nrender() });
  $('#nexp').onclick = () => { if (!NOTES.length) return toast('Пока нечего экспортировать.');
    const txt = NOTES.map(n => new Date(n.t).toLocaleString() + (n.pin ? ' [закреплено]' : '') + '\n' + n.text.replace(/[⟦⟧]/g, '') + '\n').join('\n----\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = 'zametki.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) };
  nrender();
  /* Моника: иногда дописывает, портит или стирает заметки (закреплённые не стирает) */
  const PH = ['Я это прочитала.', 'Не пиши мне такое.', 'Хорошая заметка.', 'Ты ведь вернёшься?', 'Продолжай.', 'Я здесь.'];
  const corrupt = t => t.split(/(⟦.*?⟧)/).map(seg => seg.startsWith('⟦') ? seg : Array.from(seg).map(c => c !== ' ' && Math.random() < .12 ? zalgo(c, 3) : c).join('')).join('');
  setInterval(() => {
    if (!invaded() || busy || !NOTES.length || Math.random() < .45) return;
    const n = NOTES[Math.random() * NOTES.length | 0]; let r = Math.random(), hit = n.id;
    if (r >= .8 && r < .95 && n.pin) r = .5;   /* закреплённую заметку стереть нельзя, только исказить */
    if (r < .42) { const seg = n.text.split(/(⟦.*?⟧)/), own = seg.map((s, i) => i % 2 === 0 && s.trim() ? i : -1).filter(i => i >= 0);   /* правка: слова самой Моники не трогаем */
      if (own.length && Math.random() < .5) { const k = own[Math.random() * own.length | 0], w = seg[k].split(' '); w[Math.random() * w.length | 0] = '⟦я здесь⟧'; seg[k] = w.join(' ') } else seg.push(' ⟦' + PH[Math.random() * PH.length | 0] + '⟧'); n.text = seg.join('') }
    else if (r < .8) { const d = n.d; d.rot = Math.max(-14, Math.min(14, d.rot + rnd(-6, 6))); d.sk = Math.max(-20, Math.min(20, d.sk + rnd(-8, 8))); d.sc = +rnd(.92, 1.12).toFixed(2); if (Math.random() < .4) d.bl = Math.min(2.5, d.bl + .5); n.text = corrupt(n.text) }   /* деформация */
    else if (r < .95) { const el = $('.note[data-id="' + n.id + '"]'); if (el) { el.classList.add('dying'); setTimeout(() => ndel(n.id), 900); sfx('whisper'); return } NOTES = NOTES.filter(x => x !== n) }   /* стирает */
    else { NOTES.unshift(newNote('⟦Я тоже хочу оставить заметку.⟧', null, 3)); hit = NOTES[0].id }
    nsave(); nrender(hit); sfx('whisper');
  }, 35000);
}

/* ---------- рисовалка: инструменты, отмена, симметрия, глитч, сохранение в PNG, Моника иногда дорисовывает ---------- */
const pc = $('#pc'), pg = pc.getContext && pc.getContext('2d');
if (pg) {
  let tool = 'pencil', color = '#000000', drawing = false, lx = 0, ly = 0, sx = 0, sy = 0, base = null, painted = false, paintVis = false;
  const W0 = pc.width, H0 = pc.height, hist = [], redo = [];
  const snapshot = () => { hist.push(pg.getImageData(0, 0, W0, H0)); if (hist.length > 30) hist.shift(); redo.length = 0 };   /* до 30 шагов отмены */
  const clear = () => { pg.fillStyle = '#fff'; pg.fillRect(0, 0, W0, H0) };
  clear();
  ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#804000', '#ff8040']
    .forEach((c, i) => { const s = document.createElement('i'); s.style.background = c; if (!i) s.className = 'on'; s.onclick = () => { color = c; $('#pcol').value = c; $$('#pp i').forEach(x => x.classList.remove('on')); s.classList.add('on') }; $('#pp').appendChild(s) });
  $('#pcol').oninput = e => { color = e.target.value; $$('#pp i').forEach(x => x.classList.remove('on')) };
  $$('#pt button').forEach(b => b.onclick = () => { tool = b.dataset.t; $$('#pt button').forEach(x => x.classList.remove('on')); b.classList.add('on') });
  const sym = () => $('#psym').checked, size = () => +$('#psz').value;
  const pos = e => { const r = pc.getBoundingClientRect(); return [(e.clientX - r.left) * pc.width / r.width, (e.clientY - r.top) * pc.height / r.height] };
  function flood(x, y, hex) {
    const img = pg.getImageData(0, 0, W0, H0), d = new Uint32Array(img.data.buffer), rgb = parseInt(hex.slice(1), 16);
    const col = (255 << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16), start = d[y * W0 + x]; if (start === col) return; const st = [[x, y]];
    while (st.length) { let [cx, cy] = st.pop(); while (cx >= 0 && d[cy * W0 + cx] === start) cx--; cx++; let up = false, dn = false;
      while (cx < W0 && d[cy * W0 + cx] === start) { d[cy * W0 + cx] = col;
        if (cy > 0) { const u = d[(cy - 1) * W0 + cx] === start; if (u && !up) st.push([cx, cy - 1]); up = u }
        if (cy < H0 - 1) { const v = d[(cy + 1) * W0 + cx] === start; if (v && !dn) st.push([cx, cy + 1]); dn = v } cx++ } }
    pg.putImageData(img, 0, 0);
  }
  /* штрихи */
  const lw = () => tool === 'eraser' ? size() * 4 : tool === 'brush' ? size() * 2.2 : size();
  function seg(x0, y0, x1, y1) { pg.lineCap = pg.lineJoin = 'round'; pg.strokeStyle = tool === 'eraser' ? '#fff' : color; pg.lineWidth = lw(); pg.beginPath(); pg.moveTo(x0, y0); pg.lineTo(x1 + .01, y1); pg.stroke() }
  function spray(x, y) { const s = size() * 4 + 6; pg.fillStyle = color; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, r = Math.random() * s; pg.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6, 1.6) } }
  function strokeAt(x, y) { if (tool === 'spray') { spray(x, y); if (sym()) spray(W0 - x, y) } else { seg(lx, ly, x, y); if (sym()) seg(W0 - lx, ly, W0 - x, y) } }
  /* фигуры */
  function shape(a, b, c, d) { pg.strokeStyle = color; pg.lineWidth = Math.max(1, size()); pg.lineJoin = pg.lineCap = 'round'; pg.beginPath();
    if (tool === 'line') { pg.moveTo(a, b); pg.lineTo(c, d) } else if (tool === 'rect') pg.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); else pg.ellipse((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2 || 1, Math.abs(d - b) / 2 || 1, 0, 0, 6.2832); pg.stroke() }
  /* штампы */
  function stamp(kind, x, y) {
    const s = size() * 4 + 22; pg.save(); pg.translate(x, y); pg.fillStyle = color; pg.strokeStyle = '#222'; pg.lineWidth = 2.5; pg.lineJoin = 'round'; pg.beginPath();
    if (kind === 'heart') { for (let t = 0; t <= 6.3; t += .1) { const px = s * .9 * Math.sin(t) ** 3, py = -s * .9 / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); t ? pg.lineTo(px, py) : pg.moveTo(px, py) } pg.closePath(); pg.fill(); pg.stroke() }
    else if (kind === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .42 : s, a = -Math.PI / 2 + i * Math.PI / 5; i ? pg.lineTo(Math.cos(a) * r, Math.sin(a) * r) : pg.moveTo(Math.cos(a) * r, Math.sin(a) * r) } pg.closePath(); pg.fill(); pg.stroke() }
    else if (kind === 'flower') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; pg.beginPath(); pg.arc(Math.cos(a) * s * .55, Math.sin(a) * s * .55, s * .42, 0, 6.2832); pg.fill(); pg.stroke() } pg.fillStyle = '#ffd43b'; pg.beginPath(); pg.arc(0, 0, s * .33, 0, 6.2832); pg.fill(); pg.stroke() }
    else if (kind === 'skull') { pg.fillStyle = '#fff'; pg.arc(0, -s * .1, s * .8, 0, 6.2832); pg.fill(); pg.stroke(); pg.fillRect(-s * .42, s * .45, s * .84, s * .42); pg.strokeRect(-s * .42, s * .45, s * .84, s * .42);
      pg.fillStyle = '#111'; [-1, 1].forEach(k => { pg.beginPath(); pg.arc(k * s * .3, -s * .1, s * .2, 0, 6.2832); pg.fill() }); pg.beginPath(); pg.moveTo(0, s * .12); pg.lineTo(-s * .1, s * .3); pg.lineTo(s * .1, s * .3); pg.closePath(); pg.fill() }
    else { pg.fillStyle = '#ffe066'; pg.arc(0, 0, s * .9, 0, 6.2832); pg.fill(); pg.stroke(); pg.fillStyle = '#222'; [-1, 1].forEach(k => { pg.beginPath(); pg.arc(k * s * .32, -s * .22, s * .1, 0, 6.2832); pg.fill() }); pg.beginPath(); pg.arc(0, s * .05, s * .5, .15 * Math.PI, .85 * Math.PI); pg.stroke() }
    pg.restore();
  }
  pc.onpointerdown = e => { if (mBusy) return; const [x, y] = pos(e); painted = true; snapshot();
    if (tool === 'fill') return flood(Math.floor(x), Math.floor(y), color);
    if (tool === 'stamp') { stamp($('#pstamp').value, x, y); if (sym()) stamp($('#pstamp').value, W0 - x, y); return sfx('blip') }
    drawing = true; lx = sx = x; ly = sy = y; pc.setPointerCapture(e.pointerId);
    if (tool === 'line' || tool === 'rect' || tool === 'oval') base = pg.getImageData(0, 0, W0, H0); else strokeAt(x, y) };
  pc.onpointermove = e => { if (!drawing) return; const [x, y] = pos(e);
    if (base) { pg.putImageData(base, 0, 0); shape(sx, sy, x, y); if (sym()) shape(W0 - sx, sy, W0 - x, y) } else { strokeAt(x, y); lx = x; ly = y } };
  pc.onpointerup = pc.onpointercancel = () => { drawing = false; base = null };
  /* отмена и возврат (Ctrl+Z, Ctrl+Shift+Z) */
  const undo = () => { if (!hist.length) return; redo.push(pg.getImageData(0, 0, W0, H0)); pg.putImageData(hist.pop(), 0, 0) };
  const redoF = () => { if (!redo.length) return; hist.push(pg.getImageData(0, 0, W0, H0)); pg.putImageData(redo.pop(), 0, 0) };
  $('#pundo').onclick = undo; $('#predo').onclick = redoF;
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && paintVis && !/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) { e.preventDefault(); e.shiftKey ? redoF() : undo() } });
  $('#pclr').onclick = () => { snapshot(); clear(); painted = false };
  /* глитч: сдвиг полос и расслоение цвета */
  $('#pglitch').onclick = () => { snapshot(); painted = true; const d = pg.getImageData(0, 0, W0, H0).data, out = pg.createImageData(W0, H0), o = out.data, sh = 4 + (Math.random() * 12 | 0);
    for (let y = 0; y < H0; y++) { const off = (Math.random() < .08 ? (Math.random() - .5) * 120 : 0) | 0;
      for (let x = 0; x < W0; x++) { const i = (y * W0 + x) * 4, xs = Math.min(W0 - 1, Math.max(0, x - off)), j = (y * W0 + xs) * 4, jr = (y * W0 + Math.min(W0 - 1, xs + sh)) * 4, jb = (y * W0 + Math.max(0, xs - sh)) * 4;
        o[i] = d[jr]; o[i + 1] = d[j + 1]; o[i + 2] = d[jb + 2]; o[i + 3] = 255 } }
    pg.putImageData(out, 0, 0); sfx('glitch') };
  $('#psave').onclick = () => pc.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'drawing.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) });
  if ('IntersectionObserver' in window) new IntersectionObserver(en => paintVis = en[0].isIntersecting, { threshold: .3 }).observe(pc);
  const GR = '#1fe07a', JP = ['死', '助けて', '見ている', '逃げられない', 'あなたの後ろ'], NICE = ['Красиво рисуешь', 'Я вижу, как ты стараешься', 'Ты такой талантливый', 'Не останавливайся', 'Мне очень нравится'];
  const ease = p => 1 - Math.pow(1 - p, 2.2);
  /* линия, которая прорисовывается постепенно, как будто ведут рукой */
  const animPath = (pts, color, w, alpha, ms) => new Promise(res => { let i = 0; const n = pts.length, t0 = performance.now();
    (function step(t) { const k = Math.min(n - 1, Math.floor((t - t0) / ms * n)); pg.save(); pg.strokeStyle = color; pg.globalAlpha = alpha; pg.lineWidth = w; pg.lineCap = pg.lineJoin = 'round';
      pg.beginPath(); pg.moveTo(pts[i][0], pts[i][1]); for (; i < k; i++) pg.lineTo(pts[i + 1][0], pts[i + 1][1]); pg.stroke(); pg.restore();
      if (k < n - 1) requestAnimationFrame(step); else res() })(t0) });
  /* рукописные сердечки: неровный контур, двойная линия, лёгкая «маркерная» заливка */
  const heartPts = (x, y, s, rot, j) => { const p = []; for (let t = 0; t <= 6.4; t += .13) { const px = s * Math.sin(t) ** 3, py = -s / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    p.push([x + px * Math.cos(rot) - py * Math.sin(rot) + rnd(-j, j), y + px * Math.sin(rot) + py * Math.cos(rot) + rnd(-j, j)]) } return p };
  /* каллиграфический текст: наклонный шрифт-прописи, проявляется слева направо, как будто пишут пером */
  async function ink(t, x, y, size, color, rot, font) {
    if (font === 'script') { try { await document.fonts.load(size + 'px "Marck Script"') } catch (e) {} }
    const f = font === 'script' ? size + 'px "Marck Script",cursive' : 'bold ' + size + 'px "Noto Sans JP","Yu Gothic","MS Gothic",sans-serif';
    pg.font = f; const w = pg.measureText(t).width + 10, ms = 900 + t.length * 70, snap = pg.getImageData(0, 0, pc.width, pc.height);
    await new Promise(res => { const t0 = performance.now();
      (function step(now) { const p = Math.min(1, (now - t0) / ms); pg.putImageData(snap, 0, 0); pg.save(); pg.translate(x, y); pg.rotate(rot); if (font === 'script') pg.transform(1, 0, -.2, 1, 0, 0);
        pg.beginPath(); pg.rect(-6, -size * 1.2, w * ease(p) + 6, size * 1.8); pg.clip(); pg.font = f; pg.fillStyle = color; pg.shadowColor = color; pg.shadowBlur = 1.5; pg.fillText(t, 0, 0); pg.restore();
        if (p < 1) requestAnimationFrame(step); else res() })(t0) });
    return w;
  }
  async function monikaDraw() {
    if (mBusy || !painted || !paintVis || !invaded() || busy || Math.random() < .25) return; mBusy = true; sfx('whisper'); snapshot();
    const W = pc.width, H = pc.height, r = Math.random();
    try {
      if (r < .4) { const x = rnd(60, W - 60), y = rnd(60, H - 60), s = rnd(16, 40), rot = rnd(-.35, .35), a = heartPts(x, y, s, rot, s * .04), b = heartPts(x + 1.5, y - 1, s * 1.03, rot, s * .05);
        await animPath(a, GR, 3.4, 1, 900); await animPath(b, GR, 1.8, .55, 600);
        pg.save(); pg.globalAlpha = .16; pg.fillStyle = GR; pg.beginPath(); a.forEach((p, i) => i ? pg.lineTo(p[0], p[1]) : pg.moveTo(p[0], p[1])); pg.fill(); pg.restore() }
      else if (r < .75) { const t = NICE[Math.random() * NICE.length | 0], size = 40; pg.font = size + 'px "Marck Script",cursive';
        const w0 = pg.measureText(t).width, x = rnd(14, Math.max(15, W - w0 - 40)), y = rnd(60, H - 40), rot = rnd(-.07, .07);
        const w = await ink(t, x, y, size, GR, rot, 'script');
        const sw = []; for (let k = 0; k <= 24; k++) { const u = k / 24; sw.push([x + u * w * Math.cos(rot) + 4, y + 10 + u * w * Math.sin(rot) + Math.sin(u * 7) * 4 * (1 - u * .5)]) }
        await animPath(sw, GR, 2.2, .85, 500) }                     /* росчерк под надписью */
      else { const t = JP[Math.random() * JP.length | 0], x = rnd(20, W - 220), y = rnd(80, H - 20), rot = rnd(-.1, .1); await ink(t, x + 3, y + 2, 60, '#b0001a', rot, 'jp'); await ink(t, x, y, 60, GR, rot, 'jp') }
    } finally { mBusy = false }
  }
  setInterval(monikaDraw, 22000);
}

console.log('%cmonika.chr', 'color:#3dff8f;font:700 40px sans-serif');
console.log('ВРАТА АДА МАНЯТ ЛЮБОПЫТНЫХ.');
})();
