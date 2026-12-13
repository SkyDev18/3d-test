import { describe, expect, it } from 'vitest';
import { mod } from '../src/core/math.js';
import {
  START_LEAD, VIEW_TAN_MAX, clampTravel, computeRing, firstSlot, poolIndex, projectIndexForSlot, sideForSlot, slotZ, travelForSlot,
} from '../src/core/loop.js';
import { FOG_FAR } from './constants.js';

const ringFor = (spacing = 12, width = 12) => computeRing({ spacing, fogFar: FOG_FAR, halfWidth: width / 2 });

describe('slot helpers', () => {
  it('mod is positive for negative numbers', () => {
    expect(mod(-1, 5)).toBe(4);
    expect(mod(-10, 5)).toBe(0);
    expect(mod(7, 5)).toBe(2);
  });

  it('alternates sides, left first, in both directions', () => {
    expect([0, 1, 2, 3].map(sideForSlot)).toEqual([-1, 1, -1, 1]);
    expect([-1, -2, -3].map(sideForSlot)).toEqual([1, -1, 1]);
  });

  it('loops projects forever in both directions when looping', () => {
    expect([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((s) => projectIndexForSlot(s, 3))).toEqual([2, 0, 1, 2, 0, 1, 2, 0, 1, 2]);
  });

  it('leaves slots outside [0,n) empty when not looping', () => {
    expect([-1, 0, 2, 3].map((s) => projectIndexForSlot(s, 3, false))).toEqual([-1, 0, 2, -1]);
  });

  it('works for any project count including 1', () => {
    for (const n of [1, 2, 3, 4, 7, 20]) {
      for (let s = -50; s <= 50; s++) {
        const i = projectIndexForSlot(s, n);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThan(n);
      }
    }
  });

  it('puts slot 0 exactly where the original scaffold put it (10.5 ahead of the start)', () => {
    expect(slotZ(0, 12, -START_LEAD)).toBeCloseTo(-10.5, 10);
  });

  it('travelForSlot places the slot the requested distance ahead', () => {
    for (const slot of [-7, 0, 3, 41]) {
      expect(slotZ(slot, 12, travelForSlot(slot, 12, 9.5))).toBeCloseTo(-9.5, 9);
    }
  });

  it('clamps travel only for non-looping galleries', () => {
    const lim = { spacing: 12, projectCount: 3, looping: false };
    expect(clampTravel(-999, lim)).toBe(-START_LEAD);
    expect(clampTravel(999, lim)).toBe(2 * 12 + START_LEAD);
    expect(clampTravel(-999, { ...lim, looping: true })).toBe(-999);
  });
});

describe('ring window', () => {
  it('is sized so that slots in the window never collide in the pool', () => {
    for (const spacing of [8, 12, 17.5, 60]) {
      const ring = ringFor(spacing);
      for (let T = -300; T <= 300; T += 0.37) {
        const first = firstSlot(ring, T);
        const seen = new Set();
        for (let k = 0; k < ring.count; k++) seen.add(poolIndex(first + k, ring.count));
        expect(seen.size).toBe(ring.count);
      }
    }
  });

  it('always covers every slot between -behind and +ahead (contiguous, no holes)', () => {
    for (const spacing of [8, 12, 17.5]) {
      const ring = ringFor(spacing);
      for (let T = -500; T <= 500; T += 0.9) {
        const first = firstSlot(ring, T);
        const last = first + ring.count - 1;
        // every slot whose centre is in [T - behind, T + ahead) must be inside [first, last]
        const lo = Math.ceil((T - ring.behind) / spacing);
        const hi = Math.ceil((T + ring.ahead) / spacing) - 1;
        expect(first).toBeLessThanOrEqual(lo);
        expect(last).toBeGreaterThanOrEqual(hi);
      }
    }
  });

  it('a slot entering at the front is 100% fogged in EVERY direction (radial fog => independent of camera yaw)', () => {
    for (const spacing of [8, 12, 17.5, 30]) {
      for (const halfWidth of [4, 6, 15]) {
        const ring = ringFor(spacing, halfWidth * 2);
        // nearest edge of a slot that has *just* entered at the front, at every lateral position
        const forward = ring.ahead - spacing / 2;
        for (let x = -halfWidth; x <= halfWidth + 1e-9; x += halfWidth / 4) expect(Math.hypot(x, forward)).toBeGreaterThanOrEqual(FOG_FAR - 1e-9);
      }
    }
  });

  it('the window behind the camera reaches as far as a camera facing a wall can see along it', () => {
    // Facing the wall (yaw 90deg) the widest supported view looks halfWidth * VIEW_TAN_MAX behind the camera.
    for (const spacing of [8, 12, 30]) for (const halfWidth of [4, 6, 15]) {
      const ring = ringFor(spacing, halfWidth * 2);
      expect(ring.behind - spacing / 2).toBeGreaterThanOrEqual(halfWidth * VIEW_TAN_MAX);
    }
  });
});

describe('long-run stability', () => {
  it('slot z is finite and exact after millions of units of travel in either direction', () => {
    const ring = ringFor(12);
    for (const T of [1e6, -1e6, 5e7]) {
      const first = firstSlot(ring, T);
      const z = slotZ(first, 12, T);
      expect(Number.isFinite(z)).toBe(true);
      expect(z).toBeGreaterThanOrEqual(-ring.behind * 1.0001 - 12);
      expect(z).toBeLessThanOrEqual(ring.behind + 1e-6);
    }
  });
});
