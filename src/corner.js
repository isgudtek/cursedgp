import * as THREE from 'three';

/**
 * Next-corner preview for the player: a small top-down picture of the track ahead, in the car's own frame (the car
 * points up the picture), with a label. It turns on BRAKE when the car is over the safe speed for the tightest part of
 * the next stretch. Visual only: it reads the track and the car, and changes neither.
 */

const AHEAD = 1.2; // m of track shown ahead of the car (zoomed out: twice the road of the first version)
const SAMPLES = 24;
const PW = 240; // canvas width in px (drawn at the same size on screen)
const VIEW_H = 120; // px: the visible picture, as before: wide and short
const ABOVE = 30; // px of transparent canvas above the picture: on a straight the arrowhead reaches past the top
const BELOW = 80; // px of transparent canvas below the car: a road that bends back (a hairpin) points the arrow down there. The worst of
// the 41 circuits puts the arrow tip 84 px below the car marker (BOTTOM is 14 + this), so 94 px of room is enough
const PH = VIEW_H + ABOVE + BELOW; // canvas height in px
const BOTTOM = 14 + BELOW; // px from the bottom edge to the car marker
const SCALE = 70; // px per metre: the 1.2 m view ahead fits the height, with the arrowhead clear of the top
const BRAKE_RATIO = 0.9; // speed / safe speed above this asks for the brakes
const TURN_MIN = 6; // curvature above this counts as a corner worth a label (per m)

const _t = new THREE.Vector3();

export class CornerPreview {
  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'corner-preview';
    this.el.setAttribute('aria-hidden', 'true');
    Object.assign(this.el.style, {
      position: 'fixed', left: '50%', top: '24vh', transform: 'translateX(-50%)', zIndex: '8', display: 'none',
      pointerEvents: 'none', textAlign: 'center', font: '700 11px monospace', letterSpacing: '.12em', color: '#e8edf3',
    });
    this.canvas = document.createElement('canvas');
    this.canvas.width = PW;
    this.canvas.height = PH;
    // The extra canvas is transparent. The negative margins give the room back, so the picture does not move.
    Object.assign(this.canvas.style, { width: `${PW}px`, height: `${PH}px`, marginTop: `-${ABOVE}px`, background: 'transparent' });
    this.label = document.createElement('div');
    this.label.style.marginTop = `${4 - BELOW}px`;
    this.el.append(this.canvas, this.label);
    document.body.appendChild(this.el);
    this.ctx = this.canvas.getContext('2d');
    this.shown = false;
  }

  show(on) {
    if (on === this.shown) return;
    this.shown = on;
    this.el.style.display = on ? 'block' : 'none';
  }

  /** Redraw for the car's position on `track`. Call at a few times a second. */
  update(track, car) {
    const u = car.u;
    const du = AHEAD / track.length;
    const T = track.tangentAt(u, _t.clone());
    const fx = T.x, fz = T.z;
    const fl = Math.hypot(fx, fz) || 1;
    const f = { x: fx / fl, z: fz / fl };
    const r = { x: -f.z, z: f.x };
    const P0 = track.curve.getPointAt(u);

    const pts = [];
    let safeAhead = Infinity;
    let kMax = 0;
    for (let k = 0; k <= SAMPLES; k++) {
      const uk = ((u + (du * k) / SAMPLES) % 1 + 1) % 1;
      const p = track.curve.getPointAt(uk);
      const dx = p.x - P0.x, dz = p.z - P0.z;
      pts.push({ x: dx * r.x + dz * r.z, y: dx * f.x + dz * f.z });
      safeAhead = Math.min(safeAhead, track.safeSpeedAt(uk));
      kMax = Math.max(kMax, Math.abs(track.curvatureAt(uk)));
    }

    const g = this.ctx;
    g.clearRect(0, 0, PW, PH);
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#e8edf3';
    g.beginPath();
    pts.forEach((q, i) => {
      const px = PW / 2 + q.x * SCALE;
      const py = PH - BOTTOM - q.y * SCALE;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.stroke();
    // Arrowhead at the far end of the drawn road, pointing further along it.
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    const ax = PW / 2 + a.x * SCALE, ay = PH - BOTTOM - a.y * SCALE;
    const bx = PW / 2 + b.x * SCALE, by = PH - BOTTOM - b.y * SCALE;
    const ang = Math.atan2(by - ay, bx - ax);
    g.fillStyle = '#ffd400';
    g.beginPath();
    const cx = Math.cos(ang), cy = Math.sin(ang);
    const px = -cy, py = cx; // perpendicular to the arrow
    const tipX = bx + 25 * cx, tipY = by + 25 * cy; // the point, 40 % further out than before
    const baseX = bx, baseY = by; // the base sits on the end of the road, so the arrow joins the segment
    g.moveTo(tipX, tipY);
    g.lineTo(baseX + 7 * px, baseY + 7 * py);
    g.lineTo(baseX - 7 * px, baseY - 7 * py);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd400'; // the car
    g.beginPath();
    g.arc(PW / 2, PH - BOTTOM, 5, 0, Math.PI * 2);
    g.fill();

    const end = pts[pts.length - 1];
    const dir = end.x > 0.03 ? 'RIGHT' : end.x < -0.03 ? 'LEFT' : 'STRAIGHT';
    const ratio = car.speed / ((safeAhead || 1) * car.spec.grip * car.hazardGrip);
    const brake = ratio > BRAKE_RATIO && kMax > TURN_MIN;
    this.label.textContent = brake ? 'BRAKE' : kMax > TURN_MIN ? dir : '';
    this.label.style.color = brake ? '#ff5a4a' : '#e8edf3';
  }
}
