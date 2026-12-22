// HUD gaya fighting game: potret + bar nyawa/energi di dua sudut atas, hitungan "N Hits", dan tulisan K.O.
// Bar mana sudah nyata; bar nyawa, hitungan pukulan, dan K.O. menunggu sistem PvP.
const CSS = `
#vs { position: fixed; inset: 0 0 auto 0; z-index: 3; pointer-events: none; display: none; font-family: Impact, 'Arial Narrow Bold', system-ui, sans-serif; }
#vs.on { display: block; }
#vs .side { position: absolute; top: calc(56px + env(safe-area-inset-top)); width: min(38vw, 430px); display: flex; gap: 8px; align-items: flex-start; }
#vs .me { left: calc(14px + env(safe-area-inset-left)); } #vs .foe { right: calc(14px + env(safe-area-inset-right)); flex-direction: row-reverse; text-align: right; }
#vs .foe[hidden] { display: none; }
#vs .face { width: 62px; height: 62px; flex: none; border-radius: 50%; border: 3px solid #fff; background: #222 center top / cover; box-shadow: 0 0 0 2px #0008, 0 2px 8px #000a; transform: skewX(-4deg); }
#vs .col { flex: 1; min-width: 0; }
#vs .name { color: #fff; font-size: 18px; letter-spacing: .04em; text-shadow: 0 1px 3px #000c; }
#vs .hp, #vs .en { position: relative; height: 12px; background: #0009; border: 2px solid #fff; transform: skewX(-18deg); overflow: hidden; }
#vs .foe .hp, #vs .foe .en { transform: skewX(18deg); }
#vs .hp i { position: absolute; inset: 0; width: 100%; background: linear-gradient(#ffb23a, #ff6a1a); transition: width .25s; }
#vs .foe .hp i { left: auto; right: 0; background: linear-gradient(#4de0c8, #17a89a); }
#vs .en { height: 7px; margin-top: 3px; width: 70%; } #vs .foe .en { margin-left: auto; }
#vs .en i { position: absolute; inset: 0; width: 100%; background: linear-gradient(#7fc4ff, #2b7bd8); transition: width .25s; }
#vs .hits { position: absolute; left: 22px; top: 150px; color: #fff; font-size: 30px; text-shadow: 0 2px 4px #000c; opacity: 0; transition: opacity .2s; }
#vs .hits.on { opacity: 1; }
#vs .ko { position: absolute; left: 0; right: 0; top: 34vh; text-align: center; color: #f6ff6a; font-size: min(18vw, 160px); letter-spacing: .2em; text-shadow: 0 0 18px #ffe94d, 0 4px 0 #8a7a00, 0 0 2px #000; opacity: 0; transform: scale(1.6); }
#vs .ko.on { animation: vsko 1.6s ease-out forwards; }
@keyframes vsko { 0% { opacity: 0; transform: scale(1.8); } 15% { opacity: 1; transform: scale(1); } 80% { opacity: 1; } 100% { opacity: 0; } }
@media (max-width: 700px), (max-height: 480px) { #vs .face { width: 44px; height: 44px; } #vs .name { font-size: 14px; } }
`;

// mana: elemen bar mana permainan, dipindah ke papan nama sendiri selama multiplayer
export function makeVersus(mana) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const el = document.createElement('div'); el.id = 'vs'; el.setAttribute('aria-hidden', 'true');
  const side = cls => `<div class="side ${cls}"><div class="face"></div><div class="col"><div class="name"></div><div class="hp"><i></i></div><div class="en"><i></i></div></div></div>`;
  el.innerHTML = side('me') + side('foe') + '<div class="hits"></div><div class="ko">K.O.</div>';
  document.body.append(el);
  const q = s => el.querySelector(s), me = q('.me'), foe = q('.foe'), hitsEl = q('.hits'), koEl = q('.ko');
  foe.hidden = true; me.querySelector('.en').remove(); const home = mana.parentElement;
  const fill = (box, name, hp, en) => { box.querySelector('.hp i').style.width = hp * 100 + '%'; const e = box.querySelector('.en i'); if (e) e.style.width = en * 100 + '%'; if (name !== undefined) box.querySelector('.name').textContent = name; };
  const face = (box, id) => { box.querySelector('.face').style.backgroundImage = id ? `url(./assets/ui/${id}.webp)` : 'none'; };
  let hits = 0, hitTimer = 0;
  return {
    show: on => { el.classList.toggle('on', on); if (on) me.querySelector('.col').append(mana); else if (el.contains(mana)) home.append(mana); },
    me: (id, name, hp = 1, en = 1) => { face(me, id); fill(me, name, hp, en); },
    foe: (id, name, hp = 1, en = 1) => { foe.hidden = !name; if (name) { face(foe, id); fill(foe, name, hp, en); } },
    hit: () => { hits++; hitsEl.textContent = hits + ' Hits'; hitsEl.classList.add('on'); clearTimeout(hitTimer); hitTimer = setTimeout(() => { hits = 0; hitsEl.classList.remove('on'); }, 2500); },
    ko: () => { koEl.classList.remove('on'); void koEl.offsetWidth; koEl.classList.add('on'); },
  };
}
