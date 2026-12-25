'use client';

export default function ErrorPage() {
  return (
    <div className="py-10">
      <h1 className="text-3xl">โหลดหน้านี้ไม่สำเร็จ</h1>
      <p className="mt-3 text-soft">ระบบหลังบ้านไม่ตอบ คำตอบที่ส่งไปแล้วยังอยู่ครบ</p>
      <button type="button" className="btn btn-main mt-6" onClick={() => location.reload()}>โหลดใหม่</button>
    </div>
  );
}
