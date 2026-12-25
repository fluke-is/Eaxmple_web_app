import { describe, expect, it } from 'vitest';
import { PASS_THETA, adaptiveScore, allocate, estimate, playableQuestions, shouldStop } from '../src/adaptive.js';

const run = (n: number, correct: (i: number) => boolean) => Array.from({ length: n }, (_, i) => ({ difficulty: (i % 3) + 1, correct: correct(i) }));

describe('adaptive', () => {
  it('ตอบถูกมากกว่าต้องได้ความสามารถสูงกว่า', () => {
    expect(estimate(run(30, () => true)).theta).toBeGreaterThan(estimate(run(30, (i) => i % 2 === 0)).theta);
  });
  it('ไม่จบก่อนครบขั้นต่ำ แม้ผลชัดเจนแล้ว', () => {
    expect(shouldStop(run(99, () => false), 100, 125)).toBe(false);
    expect(shouldStop(run(100, () => false), 100, 125)).toBe(true);
  });
  it('ผลที่ก้ำกึ่งทำต่อจนครบสูงสุด', () => {
    const borderline = run(100, (i) => i % 10 < 7);
    expect(Math.abs(estimate(borderline).theta - PASS_THETA)).toBeLessThan(0.4);
    expect(shouldStop(borderline, 100, 125)).toBe(false);
    expect(shouldStop(run(125, (i) => i % 10 < 7), 100, 125)).toBe(true);
  });
  it('คะแนนไม่ขัดกับผลผ่านหรือไม่ผ่าน และหมดเวลาก่อนขั้นต่ำไม่ผ่าน', () => {
    for (const rate of [0, 3, 5, 6, 7, 8, 9, 10]) {
      const r = adaptiveScore(run(100, (i) => i % 10 < rate), 100, 700, 1000);
      expect(r.score >= 700).toBe(r.passed);
    }
    expect(adaptiveScore(run(50, () => true), 100, 700, 1000)).toEqual({ passed: false, score: 699 });
  });
});

describe('playableQuestions', () => {
  it('ใช้โดเมนที่ขาดที่สุดเป็นตัวกำหนด และไม่เกินจำนวนจริง', () => {
    expect(playableQuestions(100, [{ weight: 50, available: 10 }, { weight: 50, available: 90 }])).toBe(20);
    expect(playableQuestions(100, [{ weight: 50, available: 500 }, { weight: 50, available: 500 }])).toBe(100);
    expect(playableQuestions(100, [{ weight: 50, available: 0 }, { weight: 50, available: 30 }])).toBe(30);
    expect(playableQuestions(100, [{ weight: 100, available: 0 }])).toBe(0);
  });
});

describe('allocate', () => {
  it('แบ่งตามน้ำหนัก', () => {
    const d = [26, 10, 22, 24, 18].map((weight) => ({ weight, available: 500 }));
    expect(allocate(100, d)).toEqual([26, 10, 22, 24, 18]);
  });
  it('โดเมนที่ข้อไม่พอเฉลี่ยไปโดเมนอื่น', () => {
    expect(allocate(10, [{ weight: 50, available: 2 }, { weight: 50, available: 20 }])).toEqual([2, 8]);
    expect(allocate(10, [{ weight: 50, available: 2 }, { weight: 50, available: 3 }])).toEqual([2, 3]);
  });
});
