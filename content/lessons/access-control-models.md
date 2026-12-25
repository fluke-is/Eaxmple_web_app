---
title_th: Least Privilege, Separation of Duties และ Access Control Model
title_en: Least Privilege, Separation of Duties and Access Control Models
summary_th: ใช้หลัก least privilege, need to know และ separation of duties ให้เป็น พร้อมแยก DAC, MAC, RBAC, ABAC และ rule-based จากคำใบ้ในโจทย์
minutes: 13
level: beginner
quiz: [cc-d3-003, cc-d3-005, cc-d3-006, cc-d3-007, cc-d3-013, cc-d3-014, cc-d3-015, cc-d3-016, cc-d3-028, cc-d3-038, cc-d3-039, cc-d3-040, cc-d3-041, cc-d3-042]
sources:
  - { name: "NIST SP 800-162: Guide to ABAC", url: "https://csrc.nist.gov/pubs/sp/800/162/upd2/final" }
---
## เรียนจบบทนี้คุณจะ

- เลือกหลักที่ตรงกับสถานการณ์ได้
- แยก access control model จากคำใบ้ได้

## Subject, object, rule

ทุกการควบคุมสิทธิ์มีสามส่วน

- **Subject** ผู้ขอ เช่น ผู้ใช้หรือโปรแกรม
- **Object** สิ่งที่ถูกขอ เช่น ไฟล์หรือฐานข้อมูล
- **Rule** กฎที่ตัดสินว่าให้หรือไม่

## หลักการสำคัญ

| หลัก | ความหมาย | ตัวอย่าง |
|---|---|---|
| **Least privilege** | สิทธิ์น้อยที่สุดที่ทำงานได้ | help desk รีเซ็ตรหัสได้ แต่ไม่ใช่ domain admin |
| **Need to know** | เห็นเฉพาะข้อมูลที่งานต้องใช้ แม้ระดับสิทธิ์สูงพอ | มี clearance แต่ไม่ได้อยู่ในโครงการ จึงเปิดเอกสารไม่ได้ |
| **Separation of duties** | แบ่งงานสำคัญให้หลายคน | คนสร้างผู้ขายไม่ใช่คนอนุมัติจ่าย |
| **Dual control** | ต้องมีสองคนทำพร้อมกัน | เปิดตู้เซฟด้วยกุญแจสองดอก |

Separation of duties ไม่ได้ทำให้ทุจริตเป็นไปไม่ได้ แต่ทำให้ต้องสมรู้ร่วมคิด (**collusion**) ซึ่งยากกว่า

**Job rotation** และ **mandatory vacation** ช่วยให้คนอื่นได้เห็นงาน จึงเปิดเผยความผิดปกติที่ซ่อนอยู่

## Access control model

| Model | ใครหรืออะไรตัดสิน | คำใบ้ในโจทย์ |
|---|---|---|
| **DAC** | เจ้าของข้อมูล | *owner grants, shares at their discretion* |
| **MAC** | ระบบกลาง ตามป้ายและ clearance | *labels, clearance, classified* |
| **RBAC** | บทบาทงาน | *job title, role, all nurses* |
| **ABAC** | หลายคุณลักษณะร่วมกัน | *department, device, location, time* |
| **Rule-based** | กฎเดียวกันกับทุกคน | *firewall rule, if-then* |

ตัวย่อ MAC มีสองความหมาย ในเรื่องเครือข่ายคือหมายเลขการ์ดเครือข่าย ในเรื่องสิทธิ์คือ Mandatory Access Control

### เลือกใช้เมื่อไร

- พนักงานจำนวนมาก งานชัดเจน: **RBAC** จัดการง่าย คนย้ายงานก็เปลี่ยนบทบาท
- ต้องดูบริบทด้วย เช่น อุปกรณ์และเวลา: **ABAC** ยืดหยุ่นแต่ซับซ้อนกว่า
- ความลับทางทหาร: **MAC** เข้มที่สุด
- แชร์ไฟล์ทั่วไป: **DAC** สะดวก แต่คุมยาก

## กับดักในข้อสอบ

- *Two people must act together* คือ dual control ส่วน *different people do different steps* คือ separation of duties
- *Has clearance but no business reason* คือ need to know
- Role กับ rule เขียนคล้ายกัน อ่านให้ดี

## สรุป

- ให้น้อย แบ่งงาน และดูว่างานต้องใช้จริงไหม
- Owner = DAC, label = MAC, job = RBAC, หลายเงื่อนไข = ABAC
