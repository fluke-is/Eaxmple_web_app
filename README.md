# เว็บฝึกสอน

เว็บเรียนความปลอดภัยไซเบอร์ภาษาไทยตั้งแต่ศูนย์ พร้อมโจทย์ภาษาอังกฤษที่มีคำแปลและเฉลย และข้อสอบจำลอง ISC2 CC

| ส่วน | ใช้ | ที่อยู่ |
| --- | --- | --- |
| หน้าเว็บ | Next.js 16, Tailwind CSS 4 | `apps/web` |
| API | Express 5, TypeScript | `apps/api` |
| ฐานข้อมูล | PostgreSQL 16 | `apps/api/migrations` |
| เนื้อหา | Markdown และ JSON | `content` |

## เริ่มใช้งาน

ต้องมี Node.js 22 ขึ้นไป และ Docker (หรือ PostgreSQL ที่ติดตั้งเอง)

```bash
npm install
cp .env.example .env
docker compose up -d
npm run content:import -- content
npm run admin:create -- you@example.com
npm run dev
```

เปิด http://localhost:3000 แล้วเข้าสู่ระบบด้วยบัญชีที่สร้างเพื่อจัดการเนื้อหาที่ `/admin`

## เพิ่มเนื้อหา

- ทำผ่านเว็บที่ `/admin` เพิ่มหัวข้อหลัก หัวข้อย่อย บทเรียน และโจทย์ได้
- หรือแก้ไฟล์ใน `content` แล้วสั่ง `npm run content:import -- content` รูปแบบอยู่ที่ [content/FORMAT.md](content/FORMAT.md)

การนำเข้าเขียนทับรายการที่ `slug` หรือ `id` ตรงกัน ถ้าแก้ผ่านเว็บแล้วนำเข้าไฟล์เดิมซ้ำ สิ่งที่แก้ในเว็บจะหาย ชุดข้อสอบจำลองแก้ได้จากไฟล์ `exams.json` เท่านั้น

## โหมดทำข้อสอบ

- **ฝึก** ไม่จับเวลา เฉลยทันทีหลังตอบ เลือกได้ทีละโมดูลหรือหลายโมดูล กำหนดจำนวน ความยาก หรือเฉพาะข้อที่เคยผิด
- **จำลองสอบ** ใช้กติกาจาก `exams.json` จับเวลาที่เซิร์ฟเวอร์ เฉลยหลังส่ง ถ้าคลังยังไม่พอ ระบบลดจำนวนข้อโดยคงสัดส่วนโดเมน

คะแนนแบบ adaptive เป็นค่าประมาณจากระดับความยาก 1 ถึง 3 เพราะผู้จัดสอบไม่เปิดเผยสูตรจริง

## ทดสอบ

ชุดทดสอบล้างฐานข้อมูลทุกครั้ง จึงใช้ฐานแยกชื่อ `learn_test`

```bash
docker compose exec db createdb -U postgres learn_test
npm test
npm run typecheck
```

## ขึ้นเซิร์ฟเวอร์จริง

`npm run build` แล้วรัน `npm start -w api` และ `npm start -w web`

- ตั้ง `COOKIE_SECURE=true` และใช้ HTTPS
- ตั้ง `SITE_URL` เป็นโดเมนจริง ใช้กับ canonical, sitemap และลิงก์แชร์
- เปิดให้ภายนอกเข้าถึงเฉพาะเว็บ (พอร์ต 3000) ไม่ใช่ API (พอร์ต 4000)
- ยังไม่มีการยืนยันอีเมลและกู้รหัสผ่านทางอีเมล ผู้ดูแลตั้งรหัสตัวเองใหม่ได้ด้วย `npm run admin:create`

## สิทธิ์ใช้งานเนื้อหา

โจทย์บางข้อมาจากแหล่งที่อนุญาตให้ใช้ต่อ ดู [content/ATTRIBUTION.md](content/ATTRIBUTION.md) โครงการนี้ไม่มีความเกี่ยวข้องกับ ISC2
