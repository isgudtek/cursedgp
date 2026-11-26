/**
 * Opening screen: the still title frame with the logo, and "CLICK ANYWHERE TO START" under it. The track stays frozen
 * until the first click; that click starts the title soundtrack and the track preview. Browsers only allow sound after
 * a click, so the click is also what starts the audio.
 */

const STYLE = `
#intro { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: rgba(5, 6, 10, 0.5); cursor: pointer; user-select: none; transition: opacity .6s ease; }
body:has(#intro) #title, body:has(#intro) #title *, body:has(#intro) #tip-overlay, body:has(#intro) .wide-logo { visibility: hidden !important; }
#intro.gone { opacity: 0; pointer-events: none; }
#intro .logo { width: min(82vw, 760px); filter: drop-shadow(0 0 16px rgba(190, 140, 255, 0.45)); pointer-events: none; }
#intro .hint { margin-top: 26px; font: 700 14px monospace; letter-spacing: .3em; color: #f1e6ff; text-shadow: 0 0 10px rgba(0, 0, 0, .9);
  animation: intro-blink 1.4s steps(2, start) infinite; pointer-events: none; }
@keyframes intro-blink { 50% { opacity: .2; } }
@media (prefers-reduced-motion: reduce) { #intro .hint { animation: none; } }
`;

/**
 * Mount the opening. `onStart` runs once, inside the first click.
 * @param {() => void} onStart
 */
export function mountIntro(onStart) {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'intro';
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.innerHTML = `<img class="logo" alt="Cursed GP" src="${import.meta.env.BASE_URL}cursedGP_logo.png"><div class="hint">CLICK ANYWHERE TO START</div>`;
  document.body.appendChild(el);

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    onStart();
    el.classList.add('gone');
    setTimeout(() => {
      el.remove();
      style.remove();
    }, 650);
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') start();
  });
  el.focus();
}
