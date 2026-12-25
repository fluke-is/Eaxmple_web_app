---
title_th: ประเภทและหน้าที่ของ Security Control
title_en: Security Control Types and Functions
summary_th: แยก technical, administrative และ physical control พร้อมหน้าที่ preventive, detective, corrective, deterrent และ compensating ด้วยตัวอย่างจริง
minutes: 11
level: beginner
quiz: [cc-d1-005, cc-d1-009, cc-d1-014, cc-d1-019, cc-d1-020, cc-d1-027, cc-d1-028, cc-d1-041, cc-d1-042, cc-d1-043]
sources:
  - { name: "ISC2 CC Exam Outline, objective 1.4", url: "https://www.isc2.org/certifications/cc/cc-certification-exam-outline" }
---
## เรียนจบบทนี้คุณจะ

- จัด control เข้าประเภทและหน้าที่ได้
- รู้ว่าโจทย์กำลังถามแกนไหน

Control จัดได้สองแกน และหนึ่ง control มีคำตอบทั้งสองแกนพร้อมกัน

## แกนที่ 1: ทำงานด้วยอะไร (type)

| ประเภท | ทำงานด้วย | ตัวอย่าง |
|---|---|---|
| **Technical** (logical) | เทคโนโลยี | firewall, encryption, MFA |
| **Administrative** (managerial) | นโยบายและคน | การอบรม ตรวจประวัติ ขั้นตอนอนุมัติ |
| **Physical** | สิ่งที่จับต้องได้ | รั้ว กุญแจ ยาม กล้อง |

เครื่องอ่านบัตรหน้าห้อง server ใช้เทคโนโลยี แต่คุมการเข้า **สถานที่** ข้อสอบจึงมักนับเป็น physical

## แกนที่ 2: ทำหน้าที่อะไร (function)

| หน้าที่ | ทำเมื่อไร | ตัวอย่าง |
|---|---|---|
| **Deterrent** | ทำให้ไม่กล้าลงมือ | ป้าย "มีกล้องวงจรปิด" |
| **Preventive** | กันไม่ให้เกิด | ล็อกประตู, firewall |
| **Detective** | พบเมื่อเกิดหรือหลังเกิด | IDS, ตรวจ log |
| **Corrective** | แก้ให้กลับมาดี | ลบมัลแวร์ กู้จาก backup |
| **Compensating** | ใช้แทนเมื่อทำวิธีหลักไม่ได้ | แยกเครือข่ายให้เครื่องที่แพตช์ไม่ได้ |

บางตำราแยก **recovery** ออกจาก corrective และเพิ่ม **directive** ซึ่งสั่งให้ทำตาม เช่น นโยบาย

## ตัวอย่างสองแกนพร้อมกัน

| Control | ประเภท | หน้าที่ |
|---|---|---|
| ยามตรวจบัตรก่อนเข้า | Physical | Preventive |
| ระบบแจ้งเตือนล็อกอินผิดปกติ | Technical | Detective |
| อบรมเรื่อง phishing | Administrative | Preventive |
| ทบทวนสิทธิ์ทุกไตรมาส | Administrative | Detective |

กล้องวงจรปิดเป็นได้หลายหน้าที่ คนเห็นแล้วไม่กล้าคือ deterrent ดูภาพย้อนหลังคือ detective ให้ยึดจุดประสงค์ที่โจทย์บอก

## เลือก control อย่างไร

- เลือกให้เหมาะกับความเสี่ยง ไม่ใช่เลือกตัวที่แพงที่สุด
- ใช้หลายประเภทร่วมกัน ตามหลัก defense in depth
- ตรวจว่ายังใช้ได้ผลอยู่ firewall ที่ไม่มีใครดูกฎมาสามปีอาจไม่ช่วยแล้ว

## สรุป

- โจทย์ถาม type ให้ดูว่าทำงานด้วยอะไร ถาม function ให้ดูว่าทำหน้าที่อะไร
- เห็น *instead of* หรือ *cannot implement* ให้นึกถึง compensating
