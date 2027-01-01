/**
 * Round 464: where a map's frame goes as fingers move on it (src/lib/browse/map-draw.ts `movedFrame`). On 97885db8 there was
 * no such reading: the map had no touch of its own.
 */
import { describe, expect, it } from 'vitest';
import { holdOf, movedFrame, WORLD, type Frame } from '../../src/lib/browse/map-draw';

const box = { left: 10, top: 100, width: 360, height: 240 }; // a phone's: taller than the map's 12:5
/** The longitude and latitude (as -y) drawn at a point of the screen. */
const spot = (f: Frame, x: number, y: number) => { const u = Math.max(f.w / box.width, f.h / box.height); return [f.x + f.w / 2 + (x - box.left - box.width / 2) * u, f.y + f.h / 2 + (y - box.top - box.height / 2) * u]; };

describe('a map moved by hand', () => {
  it('keeps the spot between two fingers between them as they part', () => {
    const a = holdOf([{ x: 200, y: 200 }, { x: 240, y: 220 }]), b = holdOf([{ x: 150, y: 190 }, { x: 260, y: 245 }]);
    const g = movedFrame(WORLD, box, a, b);
    expect(g.w).toBeCloseTo((360 * a.d) / b.d, 6);
    const [x0, y0] = spot(WORLD, a.x, a.y), [x1, y1] = spot(g, b.x, b.y);
    expect(x1).toBeCloseTo(x0, 6); expect(y1).toBeCloseTo(y0, 6);
  });
  it('moves with one finger and keeps its size', () => {
    const f = { x: -20, y: -40, w: 72, h: 30 }, g = movedFrame(f, box, holdOf([{ x: 200, y: 200 }]), holdOf([{ x: 150, y: 210 }]));
    expect(g).toEqual({ x: -10, y: -42, w: 72, h: 30 });
  });
  it('never leaves the world, is never wider than it, nor narrower than twelve degrees', () => {
    const two = (d: number) => holdOf([{ x: 190 - d, y: 220 }, { x: 190 + d, y: 220 }]);
    expect(movedFrame(WORLD, box, two(80), two(10))).toEqual(WORLD);
    expect(movedFrame({ x: 0, y: 0, w: 24, h: 10 }, box, two(5), two(170)).w).toBe(12);
    const far = movedFrame({ x: 100, y: 20, w: 72, h: 30 }, box, holdOf([{ x: 300, y: 200 }]), holdOf([{ x: -2000, y: -2000 }]));
    expect(far).toEqual({ x: 108, y: 36, w: 72, h: 30 });
  });
});
