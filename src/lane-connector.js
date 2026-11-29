import * as THREE from 'three';
import { SLOT_HALF, RAIL_W } from './track.js';

/**
 * Lane-change connector: when a car starts sliding to the other lane, a short S-shaped strip of slot (dark groove with
 * light rails) is laid on the track from where the car is now to where it is going, and it blinks and disappears.
 * It is an indicator only: it does not follow the car and it does not persist. Visual only.
 */

const SHOW_S = 1.1; // seconds the connector is shown
const BLINK_S = 0.12; // half period of the blink
const LENGTH_M = 0.18; // metres of track the S covers
const SEGMENTS = 20;
const LIFT = 0.0015; // just above the deck, so it lies on the track and never z-fights it

const GROOVE = 0x111216;
const RAIL = 0xd9dde4;

const _pos = new THREE.Vector3();
const _pos2 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _across = new THREE.Vector3();

const smooth = (s) => s * s * (3 - 2 * s);

/** Build one ribbon (a flat strip along the path) from per-point centres and half-widths. Returns a BufferGeometry. */
function ribbon(points, halfWidths, normals) {
  const n = points.length;
  const pos = new Float32Array(n * 2 * 3);
  for (let i = 0; i < n; i++) {
    const p = points[i], d = normals[i], w = halfWidths[i];
    pos.set([p.x - d.x * w, p.y, p.z - d.z * w], (i * 2) * 3);
    pos.set([p.x + d.x * w, p.y, p.z + d.z * w], (i * 2 + 1) * 3);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, e = a + 3;
    idx.push(a, c, b, b, c, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

export class LaneConnector {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.frustumCulled = false;
    scene.add(this.root);
    const matGroove = new THREE.MeshBasicMaterial({ color: GROOVE, depthTest: true, depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const matRail = new THREE.MeshBasicMaterial({ color: RAIL, depthTest: true, depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    matGroove.side = matRail.side = THREE.DoubleSide;
    this.groove = new THREE.Mesh(new THREE.BufferGeometry(), matGroove);
    this.railL = new THREE.Mesh(new THREE.BufferGeometry(), matRail);
    this.railR = new THREE.Mesh(new THREE.BufferGeometry(), matRail);
    for (const m of [this.groove, this.railL, this.railR]) {
      m.renderOrder = 996;
      m.frustumCulled = false;
      this.root.add(m);
    }
    this.seen = null; // the last car.swap we reacted to (a new lane change is a new object)
    this.track = null;
    this.clock = 0;
    this.t = 0; // seconds of display left
  }

  /** Free the strip geometry (the track was rebuilt, or the scene is being torn down). */
  _disposeGeometry() {
    for (const m of [this.groove, this.railL, this.railR]) m.geometry.dispose();
    this.groove.geometry = new THREE.BufferGeometry();
    this.railL.geometry = new THREE.BufferGeometry();
    this.railR.geometry = new THREE.BufferGeometry();
    this.root.visible = false;
  }

  dispose() {
    this._disposeGeometry();
    this.groove.material.dispose();
    this.railL.material.dispose();
    this.scene.remove(this.root);
  }

  /** Lay the connector for a lane change that starts at track position u0, from offset `from` to offset `to`. */
  _lay(track, u0, from, to) {
    const du = LENGTH_M / track.length;
    const pts = [], normals = [], offs = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const s = i / SEGMENTS;
      const off = from + (to - from) * smooth(s);
      track.frameAt(u0 + du * s, off, _pos, _quat);
      track.frameAt(u0 + du * s, off + 0.001, _pos2, _quat);
      _across.copy(_pos2).sub(_pos);
      _across.y = 0;
      if (_across.lengthSq() < 1e-12) _across.set(1, 0, 0);
      _across.normalize();
      pts.push(new THREE.Vector3(_pos.x, _pos.y + LIFT, _pos.z));
      normals.push(_across.clone());
      offs.push(off);
    }
    const sideCentre = (side) => pts.map((p, i) => p.clone().addScaledVector(normals[i], side * (SLOT_HALF + RAIL_W / 2)));
    const rw = pts.map(() => RAIL_W / 2);
    const gw = pts.map(() => SLOT_HALF);
    const old = [this.groove.geometry, this.railL.geometry, this.railR.geometry];
    this.groove.geometry = ribbon(pts, gw, normals);
    this.railL.geometry = ribbon(sideCentre(-1), rw, normals);
    this.railR.geometry = ribbon(sideCentre(1), rw, normals);
    for (const g of old) g.dispose();
  }

  /**
   * @param {number} dt seconds
   * @param {{ swap: any, u: number, lane: number }} car the car to watch
   * @param {object} track the track currently on the table
   * @param {boolean} allowed false when the connector must not show (no race, a replay, etc.)
   */
  update(dt, car, track, allowed) {
    if (this.track !== track) {
      this.track = track;
      this.t = 0; // a rebuilt track hides it
      this.seen = null;
      this._disposeGeometry();
    }
    const swap = car.swap;
    if (swap && swap !== this.seen) {
      this.seen = swap;
      this._lay(track, car.u, swap.from, swap.to);
      this.clock = 0;
      this.t = SHOW_S;
    }
    if (this.t > 0) {
      this.t = Math.max(0, this.t - dt);
      this.clock += dt;
    }
    const blinkOn = Math.floor(this.clock / BLINK_S) % 2 === 0;
    this.root.visible = allowed && this.t > 0 && blinkOn;
  }
}
