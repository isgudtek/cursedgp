/**
 * The first screen's message area, centred in the free space beside the title card:
 *  - no tip showing (the still title): the cursed GP logo;
 *  - the idle preview: a rotating "insert coin" tip in the pixel font. On big screens the logo stays above the tip.
 * It takes no clicks, and it hides during a race.
 */
const PIXEL_TIP_CSS = `
#tip-overlay { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 11; display: none; pointer-events: none;
  text-align: center; width: min(92vw, 720px); flex-direction: column; align-items: center; gap: 18px; }
#tip-overlay .logo { display: none; width: min(92vw, 840px); height: auto; image-rendering: auto; filter: drop-shadow(0 0 14px rgba(190,140,255,0.35)); }
/* The logo shows only on the still title, when no tip is on the canvas. It flickers in like a light coming on, then
   its glow breathes. (Restarts each time it appears, since the overlay's display changes.) */
#tip-overlay.idle .logo { display: block; animation: logo-in 1.8s steps(12, end) both, logo-glow 3.6s ease-in-out 1.8s infinite; }
@keyframes logo-in {
  0% { opacity: 0; filter: blur(14px) brightness(2.2); transform: scale(0.94); }
  30% { opacity: 0.35; filter: blur(6px) brightness(1.6); transform: scale(0.99); }
  45% { opacity: 0.05; }
  60% { opacity: 0.8; filter: blur(2px) brightness(1.3); }
  80% { opacity: 0.45; }
  100% { opacity: 1; filter: none; transform: scale(1); }
}
@keyframes logo-glow {
  0%, 100% { filter: drop-shadow(0 0 10px rgba(190,140,255,0.35)); }
  50% { filter: drop-shadow(0 0 26px rgba(190,140,255,0.7)) drop-shadow(0 0 60px rgba(120,60,255,0.35)); }
}
@media (prefers-reduced-motion: reduce) { #tip-overlay.idle .logo { animation: none; } }
#tip-overlay h1 { margin: 0; display: none; font-family: 'GP Pixel', monospace; font-weight: 400; font-size: 16px; line-height: 1.8; color: #ffd400;
  letter-spacing: 0; text-transform: uppercase; text-shadow: 0 0 6px rgba(255,212,0,0.7), 0 0 18px rgba(255,160,0,0.45), 3px 3px 0 rgba(0,0,0,0.6);
  animation: tip-blink 1.6s steps(1, end) infinite; }
#tip-overlay .ingame-tag { font: 400 8px 'GP Pixel', monospace; letter-spacing: .2em; color: #b8aed0; text-align: center; margin-bottom: -6px; text-shadow: 0 0 6px rgba(0,0,0,0.9); }
#tip-overlay h1 .key { display: inline-block; padding: 2px 10px; margin: 0 4px; border: 2px solid #ffffff; border-radius: 8px;
  background: rgba(5,6,10,0.6); color: #f4f6ff; text-shadow: none; font-family: monospace; font-weight: 700; letter-spacing: .08em; }
#tip-overlay.tip h1 { display: block; }
@keyframes tip-blink { 0% { opacity: 1; } 70% { opacity: 1; } 85% { opacity: .35; } 100% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { #tip-overlay h1 { animation: none; } }
@media (max-width: 760px) { #tip-overlay h1 { font-size: 12px; } }
`;

const TIP_EVERY = 3.6; // s per tip

/** The tip list: `haunted` tips appear only in haunted mode. */
function tipsFor(haunted) {
  // Every tip carries its tag: demo tips work on the title screen; "IN GAME:" tips need a race.
  const list = [
    ['PRESS C TO CHANGE CAMERA'],
    ['IN GAME: PRESS A TO SEE THE ENEMIES'],
    ['TIP: YOU CAN RACE 1V1 ONLINE'],
    ['IN GAME: PRESS Z TO LOCATE YOUR CAR'],
    ['IN GAME: USE X TO CHANGE LANE'],
    ['IN GAME: HOLD SPACE OR THE SCREEN TO ACCELERATE'],
    ['TIP: VISIT THE GARAGE TO CHANGE YOUR CAR'],
  ];
  if (haunted) {
    list.splice(6, 0, ['IN GAME: PRESS SHIFT TO FEND OFF AMENITIES'], ['IN GAME: TIP: SHIFT GIVES 3 SHIELDS PER LAP']);
    list.push(['THEY ARE WATCHING YOU'], ['SOMETHING WAITS IN THE GRAVEYARD']);
  }
  return list;
}

// The logo sits on top of the circuit selector card (#title .card) for the whole title screen, from the opening until a
// race starts. It does not move the card. Returns false when there is no room (narrow screens): the caller then keeps the
// logo inside the centred message area.
function placeOverSelector(img) {
  const r = document.querySelector('#title .card')?.getBoundingClientRect();
  if (!r || r.width === 0 || window.innerWidth <= 760) return false;
  const ratio = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.35;
  Object.assign(img.style, {
    left: `${r.left}px`,
    top: `${Math.max(4, r.top - r.width * ratio - 10) + 50}px`, // 50 px lower than before
    width: `${r.width}px`,
  });
  return true;
}

export function createTips(onTip = () => {}) {
  const style = document.createElement('style');
  style.id = 'tip-style';
  style.textContent = PIXEL_TIP_CSS;
  document.head.appendChild(style);
  const el = document.createElement('div');
  el.id = 'tip-overlay';
  el.setAttribute('aria-live', 'polite');
  const logo = document.createElement('img');
  logo.className = 'logo';
  logo.alt = 'Cursed GP';
  logo.src = `${import.meta.env.BASE_URL}cursedGP_logo.png`;
  const h1 = document.createElement('h1');
  // The 'IN GAME' tag: a small line centred above the tip, so the tip itself stays readable.
  const tag = document.createElement('div');
  tag.className = 'ingame-tag';
  tag.textContent = 'IN GAME';
  tag.style.display = 'none';
  el.append(logo, tag, h1);
  document.body.appendChild(el);
  const wideLogo = document.createElement('img'); // the logo over the circuit selector
  wideLogo.className = 'wide-logo';
  wideLogo.alt = 'Cursed GP';
  wideLogo.src = logo.src;
  Object.assign(wideLogo.style, { position: 'fixed', display: 'none', zIndex: '60', pointerEvents: 'none', filter: 'drop-shadow(0 0 14px rgba(190,140,255,0.35))' });
  document.body.appendChild(wideLogo);

  let t = 0;
  let index = -1;
  let shown = false;
  let lastText = '';
  let lastMode = '';
  return {
    /**
     * @param {number} dt
     * @param {boolean} on true while the title preview runs (the tips rotate)
     * @param {boolean} haunted the haunted setting
     * @param {() => {x:number,y:number,w:number,h:number}} areaFn the free area to centre in (the safe area)
     * @param {boolean} racing true during a race: nothing is shown
     */
    update(dt, on, haunted, areaFn, racing = false) {
      if (racing) {
        el.style.display = 'none';
        wideLogo.style.display = 'none';
        shown = false;
        return;
      }
      const wide = placeOverSelector(wideLogo);
      wideLogo.style.display = wide ? 'block' : 'none';
      if (!on) {
        // The still title: the logo fills the message area; no tip.
        if (lastMode !== 'idle') {
          el.className = 'idle';
          lastMode = 'idle';
        }
        shown = false;
        logo.style.display = wide ? 'none' : ''; // on the wide screen the logo is the one over the card
      } else {
        if (!shown) {
          shown = true;
          t = TIP_EVERY; // the first tip comes at once
          index = -1;
        }
        t += dt;
        const list = tipsFor(haunted);
        if (t >= TIP_EVERY) {
          t = 0;
          index = (index + 1) % list.length;
        }
        const [text] = list[Math.max(0, index) % list.length];
        if (text !== lastText) {
          lastText = text;
          // The 'IN GAME:' prefix moves to a small tag above the tip. SHIFT is drawn as the on-screen Shift counter.
          const ingame = text.startsWith('IN GAME: ');
          tag.style.display = ingame ? 'block' : 'none';
          const body = ingame ? text.slice('IN GAME: '.length) : text;
          if (/SHIFT/.test(body)) h1.innerHTML = body.replace('SHIFT', '<span class="key">SHIFT</span>');
          else h1.textContent = body;
          onTip(text); // the demo can act with the tip (the locate tip shows the car arrow)
        }
        const mode = 'tip';
        if (lastMode !== mode) {
          el.className = mode;
          lastMode = mode;
        }
      }
      const a = areaFn();
      el.style.left = `${Math.round(a.x + a.w / 2)}px`;
      el.style.top = `${Math.round(a.y + a.h / 2)}px`;
      el.style.display = 'flex';
    },
  };
}
