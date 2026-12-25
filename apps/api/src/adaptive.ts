/**
 * แบบจำลอง Rasch อย่างย่อสำหรับข้อสอบแบบ adaptive
 * ข้อสอบจริงใช้ค่าความยากที่ปรับเทียบจากผู้สอบจำนวนมาก ที่นี่ใช้ระดับความยาก 1-3 แทน ผลจึงเป็นค่าประมาณ
 */
const DIFFICULTY: Record<number, number> = { 1: -1, 2: 0, 3: 1 };
/** ความสามารถที่ตอบข้อระดับกลางถูก 70% */
export const PASS_THETA = Math.log(0.7 / 0.3);
const Z95 = 1.96;
const GRID = Array.from({ length: 81 }, (_, i) => -4 + i * 0.1);

export type Graded = { difficulty: number; correct: boolean };

/** ประมาณความสามารถแบบ EAP โดยใช้ prior N(0, 1) */
export function estimate(items: Graded[]): { theta: number; se: number } {
  const logs = GRID.map((t) =>
    items.reduce((sum, it) => {
      const p = 1 / (1 + Math.exp(DIFFICULTY[it.difficulty]! - t));
      return sum + Math.log(it.correct ? p : 1 - p);
    }, (-t * t) / 2),
  );
  const top = Math.max(...logs);
  const w = logs.map((l) => Math.exp(l - top));
  const total = w.reduce((a, b) => a + b, 0);
  const theta = GRID.reduce((s, t, i) => s + t * w[i]!, 0) / total;
  const variance = GRID.reduce((s, t, i) => s + (t - theta) ** 2 * w[i]!, 0) / total;
  return { theta, se: Math.sqrt(variance) };
}

/** จบได้เมื่อครบขั้นต่ำและมั่นใจ 95% ว่าผ่านหรือไม่ผ่าน หรือเมื่อครบจำนวนสูงสุด */
export function shouldStop(items: Graded[], min: number, max: number): boolean {
  if (items.length >= max) return true;
  if (items.length < min) return false;
  const { theta, se } = estimate(items);
  return Math.abs(theta - PASS_THETA) > Z95 * se;
}

/** ระดับความยากที่ใกล้ความสามารถปัจจุบันที่สุด เรียงจากใกล้ไปไกล */
export function difficultyOrder(items: Graded[]): number[] {
  const { theta } = estimate(items);
  return [1, 2, 3].sort((a, b) => Math.abs(DIFFICULTY[a]! - theta) - Math.abs(DIFFICULTY[b]! - theta));
}

export function adaptiveScore(items: Graded[], minQuestions: number, passScore: number, maxScore: number): { score: number; passed: boolean } {
  const { theta } = estimate(items);
  // หมดเวลาก่อนครบขั้นต่ำถือว่าไม่ผ่าน
  const passed = items.length >= minQuestions && theta >= PASS_THETA;
  const raw = Math.round(passScore + (theta - PASS_THETA) * maxScore * 0.13);
  return { passed, score: Math.max(0, Math.min(passed ? maxScore : passScore - 1, raw)) };
}

/**
 * จำนวนข้อมากที่สุดที่ยังรักษาสัดส่วนโดเมนไว้ได้ด้วยข้อสอบที่มีในคลัง
 * โดเมนที่ยังไม่มีข้อเลยถูกข้าม ไม่อย่างนั้นจะสอบไม่ได้จนกว่าจะครบทุกโดเมน
 */
export function playableQuestions(maxQuestions: number, domains: { weight: number; available: number }[]): number {
  const ready = domains.filter((d) => d.available > 0);
  if (!ready.length) return 0;
  const weight = ready.reduce((s, d) => s + d.weight, 0);
  const limit = Math.min(...ready.map((d) => (d.available * weight) / d.weight));
  return Math.max(1, Math.min(maxQuestions, Math.floor(limit + 1e-9)));
}

/**
 * แบ่งจำนวนข้อตามน้ำหนักโดเมน ไม่เกินที่คลังมี ส่วนที่ขาดเฉลี่ยไปโดเมนอื่น
 * ลำดับผลลัพธ์ตรงกับลำดับที่ส่งเข้ามา
 */
export function allocate(total: number, domains: { weight: number; available: number }[]): number[] {
  const counts = domains.map(() => 0);
  for (let n = 0; n < total; n++) {
    let best = -1;
    let bestGap = -Infinity;
    domains.forEach((d, i) => {
      if (counts[i]! >= d.available) return;
      const gap = (d.weight * (n + 1)) / 100 - counts[i]!;
      if (gap > bestGap) [best, bestGap] = [i, gap];
    });
    if (best < 0) break;
    counts[best]!++;
  }
  return counts;
}
