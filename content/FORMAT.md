# รูปแบบข้อมูลเนื้อหา (v1)

ทุกไฟล์อยู่ใน `/mnt/project-files/content/` เป็น UTF-8 เว็บนำเข้าด้วย `npm run content:import -- <โฟลเดอร์>`
นำเข้าซ้ำได้ ใช้ `slug` และ `id` เป็นตัวระบุ ห้ามเปลี่ยนหลังเผยแพร่ (a-z 0-9 และ - เท่านั้น)

```
content/
  topics.json            อาร์เรย์ของหัวข้อทั้งหมด
  lessons/<slug>.md      หนึ่งบทเรียนต่อหนึ่งไฟล์ (ชื่อไฟล์ = slug)
  questions/*.json       อาร์เรย์ของข้อสอบ แบ่งกี่ไฟล์ก็ได้
  exams.json             อาร์เรย์ของชุดข้อสอบ
```

## topics.json
```json
[
  { "slug": "cyber-security", "parent": null, "order": 1,
    "title_th": "ความปลอดภัยไซเบอร์", "title_en": "Cyber Security",
    "summary_th": "1-2 ประโยค ใช้เป็นคำอธิบาย SEO ด้วย (ไม่เกิน 300 ตัวอักษร)",
    "lessons": [] },
  { "slug": "network-basics", "parent": "cyber-security", "order": 1,
    "title_th": "เครือข่ายพื้นฐาน", "title_en": "Network Fundamentals",
    "summary_th": "...",
    "lessons": ["what-is-a-network", "osi-model"] }
]
```
- ซ้อนกี่ชั้นก็ได้ผ่าน `parent`
- `lessons` คือลำดับบทเรียนในหัวข้อนั้น **slug เดียวกันใส่ได้หลายหัวข้อ** นี่คือวิธีใช้เนื้อหาร่วมกัน
- โดเมนของข้อสอบ cert เป็นหัวข้อย่อยธรรมดา เช่น `cc-d4-network-security` ที่มี parent เป็น `isc2-cc`

## lessons/<slug>.md
```md
---
title_th: OSI Model คืออะไร
title_en: The OSI Model
summary_th: คำอธิบายสั้น ไม่เกิน 300 ตัวอักษร
minutes: 12
level: beginner        # beginner | intermediate | advanced
quiz: [net-osi-001, net-osi-002]     # id ข้อสอบท้ายบท ไม่บังคับ
sources:                              # ไม่บังคับ
  - { name: "RFC 1122", url: "https://..." }
---
เนื้อหา Markdown (GFM: ตาราง, โค้ดบล็อก) เริ่มที่หัวข้อ ## ไม่ใช้ HTML
```

## questions/*.json
```json
[
  { "id": "net-osi-001",
    "topics": ["network-basics", "cc-d4-network-security"],
    "type": "single",
    "difficulty": 1,
    "stem_en": "Which OSI layer is responsible for routing?",
    "stem_th": "OSI layer ใดทำหน้าที่ routing",
    "choices": [
      { "key": "A", "en": "Data Link", "th": "Data Link", "why_th": "ทำไมข้อนี้ผิด/ถูก" },
      { "key": "B", "en": "Network", "th": "Network", "why_th": "..." }
    ],
    "answer": ["B"],
    "explanation_th": "คำอธิบายเฉลยหลัก (Markdown ได้)",
    "lesson": "osi-model",
    "source": { "name": "เขียนขึ้นใหม่", "url": null, "license": "original" } }
]
```
- `type`: `single` (คำตอบเดียว) หรือ `multiple` (หลายคำตอบ ต้องถูกครบ)
- `topics` ใส่ได้หลายหัวข้อ ถ้าใช้ในข้อสอบจำลองต้องมี slug ของโดเมน **ตรงหนึ่งโดเมนต่อหนึ่งข้อสอบ**
- `difficulty`: 1 ง่าย 2 กลาง 3 ยาก
- `choices` 2-6 ตัวเลือก `why_th`, `lesson` และ `explanation_en` ไม่บังคับ
- `source` บังคับ: `license` บอกสิทธิ์ใช้งาน เช่น `original`, `CC BY 4.0` ถ้าคัดมาจากแหล่งอื่นต้องมี `url`

## exams.json
```json
[
  { "slug": "isc2-cc", "topic": "isc2-cc",
    "title_th": "ข้อสอบจำลอง ISC2 CC", "title_en": "ISC2 Certified in Cybersecurity",
    "summary_th": "...",
    "min_questions": 100, "max_questions": 100, "minutes": 120,
    "pass_score": 700, "max_score": 1000,
    "adaptive": false, "allow_back": false,
    "domains": [ { "topic": "cc-d1-security-principles", "weight": 26 } ],
    "notes_th": "กติกาของข้อสอบจริงที่ผู้เรียนควรรู้ (Markdown ได้)",
    "source": { "name": "...", "url": "https://...", "checked": "2026-12-25" } }
]
```
- `weight` รวมกันต้องได้ 100
- ค่าตัวเลขข้างบนเป็นตัวอย่างรูปแบบเท่านั้น ให้ใช้ค่าจากแหล่งทางการ
- `adaptive: true` = ระดับความยากปรับตามคำตอบ และจบได้เมื่อครบ `min_questions` ขึ้นไป

## ข้อควรระวัง
- เว็บสลับลำดับตัวเลือกทุกครั้ง คำอธิบายจึง **ห้ามอ้างถึงตัวอักษร** เช่น "ข้อ B ถูก" ให้อ้างด้วยข้อความของตัวเลือกแทน และไม่ใช้ตัวเลือกแบบ "All of the above" หรือ "Both A and C"
- ใส่ `"published": false` ในหัวข้อ บทเรียน หรือข้อสอบที่ยังไม่พร้อมแสดง
