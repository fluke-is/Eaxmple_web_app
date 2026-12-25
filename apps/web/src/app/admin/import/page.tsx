import { ImportForm } from '@/components/admin/import-form';

export default function ImportPage() {
  return (
    <>
      <h1 className="text-3xl">นำเข้าไฟล์</h1>
      <p className="mt-3 mb-6 max-w-2xl text-soft">
        เลือกโฟลเดอร์ที่มี topics.json, exams.json, โฟลเดอร์ lessons และ questions รายการที่รหัสตรงกันจะถูกเขียนทับ ถ้ามีข้อผิดพลาดจะไม่บันทึกอะไรเลย
      </p>
      <ImportForm />
    </>
  );
}
