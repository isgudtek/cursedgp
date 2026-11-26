/**
 * Amenities screen: the haunted hazards on the track, each with its icon, what it does, and how to answer it.
 * Opened from the title screen with the A key, and closed with Esc, A or a click. It only reads the list below.
 */

const ICON = {
  kaiju: '<path d="M6 30 L14 14 L20 18 L26 8 L30 16 L38 14 L42 24 L38 34 L8 36 Z" />',
  spider: '<circle cx="24" cy="26" r="7" /><circle cx="24" cy="15" r="4" /><path d="M17 24 L6 18 M17 28 L6 34 M31 24 L42 18 M31 28 L42 34 M18 21 L10 10 M30 21 L38 10" />',
  phantom: '<path d="M12 40 C8 30 10 14 24 8 C38 14 40 30 36 40 L32 36 L28 40 L24 36 L20 40 L16 36 Z" />',
  gargoyle: '<path d="M24 14 L8 8 L14 22 L10 30 L24 36 L38 30 L34 22 L40 8 Z" /><circle cx="19" cy="22" r="2" /><circle cx="29" cy="22" r="2" />',
  claws: '<path d="M10 40 C12 26 16 20 16 8 M24 40 C26 26 30 20 30 8 M38 40 C40 26 36 20 36 8" />',
  bats: '<path d="M24 22 C20 14 12 12 4 18 C10 18 12 22 14 26 C16 24 20 24 24 26 C28 24 32 24 34 26 C36 22 38 18 44 18 C36 12 28 14 24 22 Z" />',
  portal: '<path d="M10 40 L10 22 C10 8 38 8 38 22 L38 40" fill="none" stroke-width="5" /><circle cx="24" cy="24" r="5" />',
  skeleton: '<circle cx="24" cy="18" r="10" /><rect x="20" y="28" width="8" height="12" /><circle cx="20" cy="17" r="2" fill="#0b0d14" /><circle cx="28" cy="17" r="2" fill="#0b0d14" />',
  pumpkin: '<ellipse cx="24" cy="28" rx="16" ry="12" /><path d="M24 16 L24 10 L30 8" fill="none" stroke-width="3" /><path d="M16 26 L20 30 L24 26 L28 30 L32 26" fill="none" stroke="#0b0d14" stroke-width="2" />',
  ghost: '<path d="M12 40 L12 20 C12 8 36 8 36 20 L36 40 L32 36 L28 40 L24 36 L20 40 L16 36 Z" />',
};

const AMENITIES = [
  { icon: 'kaiju', name: 'KAIJU', text: 'A stomp beside the longest straight. The centre de-slots cars; the ring jolts them.', answer: 'Shift blocks the hit' },
  { icon: 'spider', name: 'SPIDER', text: 'Drops web patches across the lanes. Webbed cars crawl until they hold full throttle.', answer: 'Lift off, then full throttle' },
  { icon: 'phantom', name: 'PHANTOM', text: 'A hovering spectre. Its beam lifts a car off the slot and cuts its grip.', answer: 'Shift blocks the beam' },
  { icon: 'gargoyle', name: 'GARGOYLE', text: 'Hurls ectoplasm at a landing spot. A direct hit de-slots; a near miss gives a boost.', answer: 'Keep clear of the landing ring' },
  { icon: 'claws', name: 'CLAWS', text: 'Out of the track bed, one lane at a time. A rumble warns, then the claw closes.', answer: 'Change lanes on the rumble' },
  { icon: 'bats', name: 'BATS', text: 'A swarm finds a car and engulfs it. The car crawls at half speed until it lets go.', answer: 'Shift blocks the swarm' },
  { icon: 'portal', name: 'PORTAL', text: 'A glowing arch over a straight. When it opens, a car driving through slides across lanes.', answer: 'Watch for the open arch' },
  { icon: 'skeleton', name: 'SKELETON', text: 'Reaches from the verge and yanks a car off its lane.', answer: 'Shift blocks the reach' },
  { icon: 'pumpkin', name: 'PUMPKIN', text: 'Hops onto the track in front of you.', answer: 'Slow down or switch lanes' },
  { icon: 'ghost', name: 'GHOST', text: 'Slows your car for a few seconds as it passes.', answer: 'Shift shield, or accept the slow' },
];

const CSS = `
#amenities { position: fixed; inset: 0; z-index: 45; display: none; flex-direction: column; align-items: center; padding: 28px 16px;
  background: rgba(5, 6, 10, 0.88); overflow-y: auto; font-family: monospace; color: #e8e2f5; }
#amenities.on { display: flex; }
#amenities h2 { margin: 0 0 16px; font: 700 18px monospace; letter-spacing: .25em; color: #ffd400; }
#amenities .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; width: min(960px, 100%); }
#amenities .card { display: grid; grid-template-columns: 56px 1fr; gap: 12px; padding: 12px; border-radius: 10px;
  background: rgba(20, 22, 34, 0.85); border: 1px solid rgba(190, 140, 255, 0.35); }
#amenities .card svg { width: 56px; height: 56px; fill: #b48cff; stroke: #b48cff; }
#amenities .name { font: 700 13px monospace; letter-spacing: .15em; color: #f4f6ff; }
#amenities .text { margin-top: 4px; font-size: 11px; line-height: 1.45; color: #c9bfe0; }
#amenities .answer { margin-top: 6px; font: 700 10px monospace; letter-spacing: .12em; color: #ffd400; }
#amenities .close { margin-top: 18px; padding: 8px 16px; font: 700 12px monospace; letter-spacing: .15em; color: #e8e2f5;
  background: rgba(20, 22, 34, 0.9); border: 1px solid rgba(190, 140, 255, 0.55); border-radius: 8px; cursor: pointer; }
`;

/** Build the screen once. Returns { open(), close(), isOpen() }. */
export function mountAmenities() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'amenities';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Amenities');
  const cards = AMENITIES.map((a) => `<div class="card"><svg viewBox="0 0 48 48" aria-hidden="true">${ICON[a.icon]}</svg>
    <div><div class="name">${a.name}</div><div class="text">${a.text}</div><div class="answer">${a.answer.toUpperCase()}</div></div></div>`).join('');
  el.innerHTML = `<h2>AMENITIES</h2><div class="grid">${cards}</div><button class="close" type="button">CLOSE</button>`;
  document.body.appendChild(el);
  el.querySelector('.close').addEventListener('click', () => close());
  el.addEventListener('click', (e) => { if (e.target === el) close(); });

  const open = () => el.classList.add('on');
  const close = () => el.classList.remove('on');
  const isOpen = () => el.classList.contains('on');
  return { open, close, isOpen };
}
