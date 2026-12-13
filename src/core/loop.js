import { mod } from './math.js';

/*
 * Infinite-corridor maths.
 *
 * Model
 * -----
 * The camera never leaves the origin. A scalar `travel` (a JS double that is allowed to grow without
 * bound, in either direction) says how far along the corridor we are. "Slot" i is the i-th screen position,
 * at forward distance i * spacing, so its camera-relative z is  z(i) = -(i * spacing - travel).
 *
 * A fixed pool of `count` segments is re-used with `pool = mod(slot, count)`. When a slot leaves the window
 * on one side, the very same pool entry is the one that enters on the other side (slot + count): no wrap
 * branch, no teleport; every visible object moves by exactly -dTravel per frame.
 *
 * Invisible recycling
 * -------------------
 *  - FRONT: distance fog (src/core/fog.js) is radial, so everything farther than `fogFar` from the camera is
 *    100% fog colour whatever the camera yaw. A slot enters when its nearest edge is >= fogFar away.
 *  - BACK: the camera can face a wall (yaw up to 90 degrees) and then sees along that wall up to
 *    halfWidth * VIEW_TAN_MAX behind itself (VIEW_TAN_MAX = tan of the widest half field of view we support,
 *    incl. off-axis shift; ~76 degrees covers 32:9 monitors). Slots leave the window only beyond that.
 */

/** Distance between the initial camera and slot 0 (matches the original scaffold). */
export const START_LEAD = 10.5;

/** tan(half horizontal FOV) the back window is sized for (with zoom/shift): 4 ~ 76 degrees. */
export const VIEW_TAN_MAX = 4;

/**
 * @param {object} p
 * @param {number} p.spacing   distance between consecutive screens
 * @param {number} p.fogFar    distance at which fog is 100% opaque
 * @param {number} [p.halfWidth] half the corridor width
 * @param {number} [p.minBehind] minimum window kept behind the camera
 */
export function computeRing({ spacing, fogFar, halfWidth = 6, minBehind = 14 }) {
  const ahead = spacing / 2 + fogFar;
  const behind = Math.max(minBehind, halfWidth * VIEW_TAN_MAX + spacing / 2 + 1);
  const count = Math.ceil((ahead + behind) / spacing);
  return { spacing, ahead, behind, count };
}

/** Smallest slot index whose centre is at or in front of (travel - behind). */
export const firstSlot = (ring, travel) => Math.ceil((travel - ring.behind) / ring.spacing);

/** Pool entry that renders `slot`. Stable while the slot is visible. */
export const poolIndex = (slot, count) => mod(slot, count);

/** Camera-relative z of a slot's centre (negative = in front of the camera). */
export const slotZ = (slot, spacing, travel) => -(slot * spacing - travel);

/** Left wall for even slots, right wall for odd slots (same as the original scaffold). */
export const sideForSlot = (slot) => (mod(slot, 2) === 0 ? -1 : 1);

/**
 * Project index shown at `slot`. With looping the list repeats forever in both directions;
 * without it, slots outside [0, n) are empty (-1).
 */
export function projectIndexForSlot(slot, projectCount, looping = true) {
  if (looping) return mod(slot, projectCount);
  return slot >= 0 && slot < projectCount ? slot : -1;
}

/** Travel value that places `slot`'s screen `distanceAhead` units in front of the camera. */
export const travelForSlot = (slot, spacing, distanceAhead) => slot * spacing - distanceAhead;

/** Finite (looping:false) corridors stop at the first and last screen. */
export function clampTravel(travel, { spacing, projectCount, looping }) {
  if (looping) return travel;
  return Math.min(Math.max(travel, -START_LEAD), (projectCount - 1) * spacing + START_LEAD);
}
