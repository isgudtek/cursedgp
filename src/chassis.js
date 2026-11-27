/**
 * Planar chassis of a slot car: a rigid body held to the slot by its guide peg, which sits at the middle of the FRONT
 * axle. The peg is forced onto the track path and moves along it at the car's speed. The rest of the car is free to
 * turn about the peg, and the rear tyres are the only thing that holds it in line:
 *
 *   - the rear axle moves sideways when the body angle (delta) does not match the path, which gives a slip angle;
 *   - the rear tyres push back with a lateral force that grows with the slip angle and saturates at a friction limit;
 *   - the friction limit is the game's own lateral grip limit (aLimit), shared by the weight on the rear tyres,
 *     so the rear is at its limit exactly when the car reaches the corner's safe speed.
 *
 * Moment about the peg (per unit mass), with L the wheelbase and a the centre of mass behind the front axle:
 *     I_F * omega_dot = -L * F_rear + a * (a_peg . e_y)
 * where a_peg . e_y = accel * sin(delta) + speed^2 * kappa * cos(delta) is the peg's acceleration across the body.
 *
 * Conventions: angles are rotations about the vertical axis, positive to the LEFT (the same as a positive curvature
 * kappa, a left bend). delta = path heading - body heading. A positive delta means the body points to the right of the
 * path tangent at the peg. On a left bend at crawling speed delta = asin(kappa * L): the rear tucks inside the bend.
 * As the speed grows the rear tyres need a slip angle to hold the centripetal force, so the rear moves outward and
 * delta falls through zero and goes negative: the rear swings out. At the limit the rear lets go.
 *
 * It is pure maths (no three.js). Visual and audio only: the lap physics, the speed and the safe-speed derail rule
 * are not changed by it. The one thing it can add is a spin-out derail close to the limit (see hasSpun).
 */

export const CHASSIS = {
  wheelbase: 0.058, // m, front axle to rear axle, at scale 1 (front axle at z = -0.028, rear axle at z = +0.030)
  lever: 0.55, // share of the wheelbase used for the rear-swing geometry. 1 = the true body: it wags up to +-35 degrees in
  // the game's tightest S-bends, because they are tighter than the car is long. Lower = a calmer swing. The pivot stays
  // at the front axle and the tyre limits are not changed.
  comFromFront: 0.55, // centre of mass behind the front axle, as a share of the wheelbase (a little rear-heavy)
  gyration2: 0.09, // (radius of gyration / wheelbase)^2: how hard it is to turn the body about its own centre
  slipScale: 0.2, // rad: rear slip angle where the tyre force reaches 76 % of its limit (a soft, slot-car-like tyre)
  minSpeed: 0.12, // m/s: floor of the rear tyre's forward speed in the slip angle, so a standstill does not blow up
  maxDelta: 0.65, // rad (37 degrees): the body hits the rails and the slot edge beyond this, so it cannot turn further
  spinOut: 0.55, // rad of outward swing (rear outside the bend) that counts as a spin-out ...
  spinUsage: 0.95, // ... when the rear tyres are also at least this close to their friction limit
};

/** @returns {{ delta: number, omega: number, usage: number, slip: number }} */
export function createChassis() {
  return { delta: 0, omega: 0, usage: 0, slip: 0 };
}

export function resetChassis(c) {
  c.delta = 0;
  c.omega = 0;
  c.usage = 0;
  c.slip = 0;
}

/**
 * Advance the chassis by `dt` seconds.
 * @param {{ delta: number, omega: number, usage: number, slip: number }} c state, updated in place
 * @param {{ speed: number, accel: number, kappa: number, aLimit: number, scale: number }} i
 *   speed of the peg along the path (m/s), its rate of change (m/s^2), the signed path curvature (1/m, positive =
 *   left), the lateral acceleration limit (m/s^2) and the car scale
 * @param {number} dt seconds
 */
export function stepChassis(c, i, dt) {
  const L = CHASSIS.wheelbase * i.scale * CHASSIS.lever;
  const a = L * CHASSIS.comFromFront;
  const I = CHASSIS.gyration2 * L * L + a * a; // inertia about the peg (per unit mass)
  const fMax = i.aLimit * (a / L); // the rear tyres carry a/L of the weight, so that share of the grip
  const s = Math.max(0, i.speed);
  // The rear tyre damps the yaw at a rate K = L^2 * fMax / (I * slipScale * rearSpeed), which grows as the car slows.
  // Explicit steps need h * K well under 2, so the number of steps follows K (a few dozen at a crawl, 2 at speed).
  const K = (L * L * fMax) / (I * CHASSIS.slipScale * Math.max(s, CHASSIS.minSpeed));
  const n = Math.max(1, Math.min(64, Math.ceil(dt * (1.5 * K + 120))));
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    const sd = Math.sin(c.delta);
    const cd = Math.cos(c.delta);
    const vRx = Math.max(s * cd, CHASSIS.minSpeed); // rear axle speed along the body
    const vRy = s * sd - c.omega * L; // rear axle speed across the body (positive = to the left)
    c.slip = vRy / vRx;
    const t = Math.tanh(c.slip / CHASSIS.slipScale);
    c.usage = Math.abs(t);
    const fRear = -fMax * t; // lateral force on the rear axle (positive = to the left)
    const aAcross = i.accel * sd + s * s * i.kappa * cd; // peg acceleration across the body
    const omegaDot = (-L * fRear + a * aAcross) / I;
    c.omega += omegaDot * h;
    c.omega = Math.max(-40, Math.min(40, c.omega));
    c.delta += (s * i.kappa - c.omega) * h;
    if (c.delta > CHASSIS.maxDelta) {
      c.delta = CHASSIS.maxDelta;
      c.omega = Math.min(c.omega, s * i.kappa);
    } else if (c.delta < -CHASSIS.maxDelta) {
      c.delta = -CHASSIS.maxDelta;
      c.omega = Math.max(c.omega, s * i.kappa);
    }
  }
  if (s < 0.05) c.delta *= Math.exp(-8 * dt); // at a standstill the body settles in line with the slot
}

/** How far the rear is out toward the OUTSIDE of the bend, in rad (negative while it is tucked inside). */
export function outwardSwing(c, kappa) {
  return -c.delta * Math.sign(kappa);
}

/** True when the rear has swung far out with the tyres at their limit: the car spins off the slot. */
export function hasSpun(c, kappa) {
  return c.usage >= CHASSIS.spinUsage && outwardSwing(c, kappa) > CHASSIS.spinOut;
}
