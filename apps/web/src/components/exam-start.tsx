'use client';
import { useState } from 'react';
import { StartButton } from './start-button';

export function ExamStart({ slug }: { slug: string }) {
  const [thai, setThai] = useState(false);
  return (
    <>
      <p className="mt-3 max-w-2xl">เวลาเดินต่อแม้ปิดหน้านี้ ระหว่างสอบจะไม่บอกว่าข้อไหนถูกหรือผิด</p>
      <label className="my-4 flex max-w-2xl items-start gap-3 py-2">
        <input type="checkbox" className="mt-1.5 size-5 shrink-0 accent-act" checked={thai} onChange={(e) => setThai(e.target.checked)} />
        <span>แสดงคำแปลไทยระหว่างสอบ<span className="block text-soft">ห้องสอบจริงมีแต่ภาษาอังกฤษ เปิดไว้ช่วงแรกแล้วค่อยปิดเมื่อเริ่มคุ้น</span></span>
      </label>
      <StartButton main body={{ mode: 'simulation', exam: slug, thai_help: thai }}>เริ่มจับเวลา</StartButton>
    </>
  );
}
