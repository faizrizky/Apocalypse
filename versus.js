// HUD gaya fighting game: potret + bar nyawa/energi di dua sudut atas, hitungan "N Hits", dan tulisan K.O.
const CSS = `
#vs { --me: linear-gradient(#ffe27a, #ff9a1f 48%, #e2470c); --foe: linear-gradient(#a8fff0, #23cdb9 48%, #08757c); --plate: #0b0d11e0; position: fixed; inset: 0 0 auto 0; z-index: 3; pointer-events: none; display: none; font-family: var(--font); font-style: italic; font-weight: 900; color: #fff; text-transform: uppercase; }
#vs.on { display: block; }
#vs .side { position: absolute; top: calc(54px + env(safe-area-inset-top)); width: min(38vw, 470px); display: flex; gap: 14px; align-items: flex-end; }
#vs .me { left: calc(16px + env(safe-area-inset-left)); } #vs .foe { right: calc(16px + env(safe-area-inset-right)); flex-direction: row-reverse; text-align: right; }
#vs .foe[hidden] { display: none; }
#vs .face { position: relative; width: 74px; height: 74px; flex: none; transform: skewX(-12deg); background: #1a1512 47% 26% / 300%; box-shadow: 0 0 0 2px #fff, 0 0 0 5px var(--plate), -7px 7px 0 3px #ff9a1f; }
#vs .foe .face { transform: skewX(12deg); box-shadow: 0 0 0 2px #fff, 0 0 0 5px var(--plate), 7px 7px 0 3px #23cdb9; }
#vs .col { flex: 1; min-width: 0; }
#vs .name { font-size: 25px; line-height: 1.1; padding: 0 4px; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 2px 0 #000a, 0 0 8px #000a; }
#vs .hp { position: relative; height: 20px; margin: 2px 0 6px; background: var(--plate); transform: skewX(-24deg); overflow: hidden; box-shadow: 0 0 0 2px #fff, 0 4px 14px #0009; }
#vs .foe .hp, #vs .foe .mana { transform: skewX(24deg); }
#vs .hp i { position: absolute; inset: 0 auto 0 0; width: 100%; background: var(--me); transition: width .18s; } #vs .hp i::after { content: ''; position: absolute; inset: 0 0 58%; background: #ffffff59; }
#vs .hp i.lag { background: #ff3b2f; transition: width .7s .35s; } #vs .hp i.lag::after { content: none; }
#vs .foe .hp i, #vs .foe .mana i { left: auto; right: 0; } #vs .foe .hp i { background: var(--foe); } #vs .foe .hp i.lag { background: #ff3b2f; }
#vs .low .hp { animation: vslow .5s infinite alternate; } @keyframes vslow { to { box-shadow: 0 0 0 2px #ff3b2f, 0 0 18px #ff3b2f; } }
#vs .mana { width: 74%; } #vs .foe .mana { margin-left: auto; }
#vs .hits { position: absolute; left: 26px; top: 170px; font-size: 40px; text-shadow: 0 3px 0 #b0260c, 0 0 12px #000a; opacity: 0; transition: opacity .2s; }
#vs .hits.on { opacity: 1; }
#vs .score { position: absolute; left: 50%; top: calc(74px + env(safe-area-inset-top)); display: flex; align-items: center; gap: 5px; transform: translateX(-50%); }
#vs .score[hidden] { display: none; }
#vs .score b { min-width: 40px; padding: 0 5px; box-sizing: border-box; font-size: 36px; line-height: 44px; text-align: center; background: var(--plate); transform: skewX(-12deg); border-bottom: 4px solid #ff9a1f; } #vs .score b:last-child { border-color: #23cdb9; }
#vs .score i { font-size: 17px; color: #ffe27a; text-shadow: 0 2px 0 #000; }
#vs .hurt { position: fixed; inset: 0; opacity: 0; background: radial-gradient(transparent 45%, #d81e1e99); }
#vs .hurt.on { animation: vshurt .45s ease-out; } @keyframes vshurt { from { opacity: 1; } to { opacity: 0; } }
#vs .ko { position: absolute; left: 0; right: 0; top: 30vh; text-align: center; color: #fff3a8; font-size: min(26vw, 46vh, 240px); line-height: 1; letter-spacing: .04em; text-shadow: 0 0 26px #ff8a1a, 0 6px 0 #c22a08, 0 0 3px #000; opacity: 0; transform: scale(1.6); }
#vs .ko.on { animation: vsko 1.6s ease-out forwards; }
@keyframes vsko { 0% { opacity: 0; transform: scale(1.8); } 15% { opacity: 1; transform: scale(1); } 80% { opacity: 1; } 100% { opacity: 0; } }
#vs .clash { position: fixed; left: 50%; bottom: calc(7vh + env(safe-area-inset-bottom)); width: min(86vw, 860px); transform: translateX(-50%); text-align: center; }
#vs .clash[hidden] { display: none; }
#vs .clash h3 { margin: 0; font-size: clamp(34px, 7vw, 76px); line-height: 1; font-weight: 900; color: #fff3a8; text-shadow: 0 0 22px #ff8a1a, 0 4px 0 #c22a08; animation: vsshake .12s infinite alternate; }
@keyframes vsshake { from { transform: translate(-1px, 1px) rotate(-1.4deg); } to { transform: translate(1px, -1px) rotate(-.6deg); } }
#vs .clash .who { display: flex; justify-content: space-between; gap: 16px; margin: 4px 6px 14px; font-size: clamp(15px, 2.6vw, 26px); line-height: 1.1; text-shadow: 0 2px 0 #000a, 0 0 8px #000; } #vs .clash .who span:first-child { color: #ffd05a; text-align: left; } #vs .clash .who span:last-child { color: #6ff0de; text-align: right; }
#vs .clash .tug { position: relative; height: 34px; background: var(--foe); transform: skewX(-24deg); box-shadow: 0 0 0 3px #fff, 0 0 0 8px var(--plate), 0 0 34px #000; }
#vs .clash .tug i { position: absolute; inset: 0 auto 0 0; width: 50%; background: var(--me); transition: width .09s linear; }
#vs .clash .tug i::after { content: ''; position: absolute; right: -6px; top: -12px; bottom: -12px; width: 12px; background: #fff; box-shadow: 0 0 16px 6px #fff, 0 0 44px 16px #ffb23a; animation: vsspark .1s infinite alternate; } @keyframes vsspark { to { transform: scale(1.5, 1.12); } }
#vs .clash .left { height: 5px; margin: 14px 12% 0; background: var(--plate); transform: skewX(-24deg); } #vs .clash .left i { display: block; height: 100%; margin: 0 auto; background: #fff; }
#vs .clash button { pointer-events: auto; margin-top: 12px; min-width: 210px; height: 56px; border: 0; background: #d8281e; box-shadow: 0 0 0 3px #fff, 0 0 0 6px var(--plate); color: #fff; font: italic 900 32px var(--font); letter-spacing: .04em; text-transform: uppercase; touch-action: manipulation; animation: vspulse .32s infinite alternate; }
#vs .clash button.hit { background: #ff9a1f; } @keyframes vspulse { from { transform: skewX(-12deg); } to { transform: skewX(-12deg) scale(1.07); } }
@media (prefers-reduced-motion: reduce) { #vs .clash h3, #vs .clash button, #vs .clash .tug i::after, #vs .low .hp { animation: none; } #vs .clash button { transform: skewX(-12deg); } }
@media (max-height: 480px) { #vs .clash { bottom: 10px; } #vs .clash button { height: 40px; margin-top: 9px; font-size: 24px; } #vs .clash .tug { height: 20px; } #vs .clash h3 { font-size: 32px; } #vs .clash .left { margin-top: 11px; } }
#vs .count { position: fixed; left: 0; right: 0; top: 24vh; text-align: center; color: #fff3a8; font-size: min(20vw, 30vh, 190px); line-height: 1; text-shadow: 0 0 26px #ff8a1a, 0 6px 0 #c22a08, 0 0 3px #000; }
#vs .count.small { font-size: clamp(20px, 4vw, 34px); color: #fff; }
#vs .count:empty { display: none; }
#vs .count.pop { animation: vscount .5s ease-out; } @keyframes vscount { from { transform: scale(1.7); opacity: 0; } }
#vs .arrow { position: fixed; left: 0; top: 0; width: 0; height: 0; }
#vs .arrow[hidden] { display: none; }
#vs .arrow i { position: absolute; width: 34px; height: 40px; margin: -20px 0 0 -17px; background: #ff3b2f; clip-path: polygon(100% 50%, 0 0, 28% 50%, 0 100%); filter: drop-shadow(0 0 6px #000); }
#vs .arrow span { position: absolute; transform: translate(-50%, -50%); font-size: 18px; white-space: nowrap; text-shadow: 0 2px 0 #000, 0 0 8px #000; }
body.clashing #skills, body.clashing #jfly, body.clashing #touch, body.clashing #aim, body.clashing #vs .hits { visibility: hidden; }
@media (max-width: 900px), (max-height: 480px) { #vs .side { gap: 9px; } #vs .face { width: 46px; height: 46px; box-shadow: 0 0 0 2px #fff, -4px 4px 0 2px #ff9a1f; } #vs .foe .face { box-shadow: 0 0 0 2px #fff, 4px 4px 0 2px #23cdb9; } #vs .name { font-size: 17px; } #vs .hp { height: 13px; margin-bottom: 4px; } #vs .mana { height: 7px; } #vs .score { top: calc(62px + env(safe-area-inset-top)); gap: 3px; } #vs .score b { min-width: 26px; font-size: 24px; line-height: 28px; border-width: 3px; } #vs .score i { font-size: 13px; } #vs .hits { top: 125px; font-size: 30px; } }
@media (max-width: 480px) { #vs .side { width: 37vw; } #vs .face { width: 32px; height: 32px; } #vs .name { font-size: 14px; } #vs .score i { display: none; } }
@media (max-width: 350px) { #vs .side { width: 35vw; } #vs .score b { min-width: 20px; padding: 0 3px; font-size: 19px; } }
`;

// mana: elemen bar mana permainan, dipindah ke papan nama sendiri selama multiplayer
// onMash(): tombol adu jurus disentuh atau diklik
export function makeVersus(mana, onMash = () => {}) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const el = document.createElement('div'); el.id = 'vs'; el.setAttribute('aria-hidden', 'true');
  const side = cls => `<div class="side ${cls}"><div class="face"></div><div class="col"><div class="name"></div><div class="hp"><i class="lag"></i><i></i></div><div class="en mana"><i></i></div></div></div>`;
  el.innerHTML = side('me') + side('foe') + '<div class="score" hidden><b></b><i>VS</i><b></b></div><div class="hurt"></div><div class="hits"></div><div class="ko">K.O.</div><div class="count"></div><div class="arrow" hidden><i></i><span></span></div>'
    + '<div class="clash" hidden><h3>ADU JURUS!</h3><div class="who"><span></span><span></span></div><div class="tug"><i></i></div><div class="left"><i></i></div><button type="button" tabindex="-1">SPASI!</button></div>';
  document.body.append(el);
  const q = s => el.querySelector(s), me = q('.me'), foe = q('.foe'), hitsEl = q('.hits'), koEl = q('.ko'), hurtEl = q('.hurt'), countEl = q('.count'), arrow = q('.arrow'), scoreEl = q('.score'), replay = e => { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
  foe.hidden = true; me.querySelector('.en').remove(); const home = mana.parentElement;
  const fill = (box, name, hp, en) => { for (const i of box.querySelectorAll('.hp i')) i.style.width = hp * 100 + '%'; box.classList.toggle('low', hp < 0.25); const e = box.querySelector('.en i'); if (e) e.style.width = en * 100 + '%'; if (name !== undefined) box.querySelector('.name').textContent = name; };
  const face = (box, id) => { box.querySelector('.face').style.backgroundImage = id ? `url(./assets/ui/${id}.webp)` : 'none'; };
  const clash = q('.clash'), mash = clash.querySelector('button'); mash.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onMash(); }); if (matchMedia('(pointer: coarse)').matches) mash.textContent = 'KETUK TERUS!';
  let hits = 0, hitTimer = 0;
  return {
    show: on => { el.classList.toggle('on', on); if (on) me.querySelector('.col').append(mana); else if (el.contains(mana)) home.append(mana); },
    me: (id, name, hp = 1, en = 1) => { face(me, id); fill(me, name, hp, en); },
    foe: (id, name, hp = 1, en = 1) => { foe.hidden = !name; if (name) { face(foe, id); fill(foe, name, hp, en); } },
    hit: () => { hits++; hitsEl.textContent = hits + ' Hits'; hitsEl.classList.add('on'); clearTimeout(hitTimer); hitTimer = setTimeout(() => { hits = 0; hitsEl.classList.remove('on'); }, 2500); },
    // k: -1..1 dari sisi pemain ini, left: sisa waktu 0..1
    clash: (on, me, foe) => { clash.hidden = !on; document.body.classList.toggle('clashing', on); if (on) clash.querySelectorAll('.who span').forEach((s, i) => { s.textContent = [me, foe][i]; }); },
    tug: (k, left) => { clash.querySelector('.tug i').style.width = 50 + 50 * k + '%'; clash.querySelector('.left i').style.width = left * 100 + '%'; },
    mash: () => { mash.classList.add('hit'); setTimeout(() => mash.classList.remove('hit'), 60); },
    // tulisan tengah layar: hitungan mundur, FIGHT, atau pesan menunggu (small)
    count: (text, small = false) => { if (countEl.textContent === text) return; countEl.textContent = text; countEl.classList.toggle('small', small); countEl.classList.remove('pop'); if (text && !small) { void countEl.offsetWidth; countEl.classList.add('pop'); } },
    // lawan di luar layar: panah di tepi (x, y piksel; angle radian, 0 = kanan)
    arrow: at => { arrow.hidden = !at; if (!at) return; const [x, y, angle, text] = at; arrow.style.transform = `translate(${x}px, ${y}px)`; arrow.firstChild.style.transform = `rotate(${angle}rad)`; const s = arrow.lastChild; s.textContent = text; s.style.left = -Math.cos(angle) * 56 + 'px'; s.style.top = -Math.sin(angle) * 40 + 'px'; },
    ko: () => replay(koEl), hurt: () => replay(hurtEl),
    score: wins => { scoreEl.hidden = !wins; if (wins) scoreEl.querySelectorAll('b').forEach((b, i) => { b.textContent = wins[i]; }); }, // [menang pemain ini, menang lawan]
  };
}
