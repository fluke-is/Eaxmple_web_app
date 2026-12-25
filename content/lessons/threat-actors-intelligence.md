---
title_th: Threat Actor, Threat Intelligence และ Framework
title_en: Threat Actors, Threat Intelligence and Frameworks
summary_th: รู้จักผู้โจมตีและแรงจูงใจ ใช้ threat intelligence ให้เกิดประโยชน์ แยก IOC กับ TTP และเข้าใจ Cyber Kill Chain กับ MITRE ATT&CK
minutes: 13
level: intermediate
quiz: [cc-d5-015, cc-d5-030, cc-d5-031, cc-d5-032, cc-d5-045, cc-d5-046]
sources:
  - { name: "MITRE ATT&CK", url: "https://attack.mitre.org/" }
  - { name: "ISC2 CC Exam Outline, objective 5.2", url: "https://www.isc2.org/certifications/cc/cc-certification-exam-outline" }
---
## เรียนจบบทนี้คุณจะ

- แยกผู้โจมตีจากแรงจูงใจได้
- บอกความต่างของ IOC กับ TTP ได้
- รู้ว่า framework ใช้ทำอะไร

## ใครโจมตี และเพราะอะไร

| ผู้โจมตี | แรงจูงใจ | ลักษณะ |
|---|---|---|
| **Nation-state** | จารกรรม ยุทธศาสตร์ | ทรัพยากรมาก อยู่เงียบได้นาน |
| **Organized crime** | เงิน | ransomware หลอกโอนเงิน |
| **Hacktivist** | อุดมการณ์ | เปลี่ยนหน้าเว็บ DDoS ปล่อยข้อมูล |
| **Insider** | แค้น เงิน หรือพลาด | มีสิทธิ์อยู่แล้ว ตรวจพบยาก |
| **Script kiddie** | อยากลอง อยากดัง | ใช้เครื่องมือสำเร็จรูป |

**APT (Advanced Persistent Threat)** คือผู้โจมตีที่มีทักษะ มีเป้าหมายชัด และอยู่ในระบบได้นาน มักเชื่อมโยงกับรัฐ

Insider ไม่ได้ประสงค์ร้ายเสมอไป คนที่ส่งไฟล์ผิดคนก็เป็น insider threat แบบไม่ตั้งใจ

## Threat intelligence

คือข้อมูลภัยที่ **วิเคราะห์แล้วและใช้ตัดสินใจได้** รายการ IP ยาว ๆ อย่างเดียวยังเป็นเพียงข้อมูลดิบ

| ระดับ | ตอบคำถาม | ผู้ใช้ |
|---|---|---|
| **Strategic** | แนวโน้มใดกระทบธุรกิจ | ผู้บริหาร |
| **Operational** | กลุ่มใดกำลังโจมตีอุตสาหกรรมเรา | ผู้จัดการความปลอดภัย |
| **Tactical** | เขาใช้เทคนิคอะไร | ทีมป้องกัน |
| **Technical** | IP หรือ hash ใดต้องปิดกั้น | SOC และเครื่องมือ |

แหล่งข้อมูลมีทั้ง open source (OSINT), ผู้ให้บริการเชิงพาณิชย์ และกลุ่มแลกเปลี่ยนตามอุตสาหกรรม (ISAC)

## IOC กับ TTP

- **IOC (Indicator of Compromise)** ร่องรอยว่าอาจถูกเจาะ เช่น hash ของมัลแวร์ โดเมนอันตราย
- **TTP (Tactics, Techniques, Procedures)** วิธีการทำงานของผู้โจมตี

ผู้โจมตีเปลี่ยน IP ได้ในไม่กี่นาที แต่เปลี่ยนวิธีทำงานยากกว่ามาก การตรวจจับจาก TTP จึงใช้ได้นานกว่า

## Threat framework

**Cyber Kill Chain** (Lockheed Martin) มองการโจมตีเป็น 7 ขั้น

1. Reconnaissance สืบข้อมูล
2. Weaponization เตรียมอาวุธ
3. Delivery ส่งถึงเหยื่อ
4. Exploitation ใช้ช่องโหว่
5. Installation ติดตั้ง
6. Command and Control สั่งการจากระยะไกล
7. Actions on Objectives ทำตามเป้าหมาย

ตัดได้ขั้นใดขั้นหนึ่ง การโจมตีก็สะดุด

**MITRE ATT&CK** เป็นฐานความรู้ของ tactic (เป้าหมายของขั้นนั้น) และ technique (วิธีทำ) จากการโจมตีที่พบจริง ใช้ตรวจว่าเราตรวจจับเทคนิคใดได้บ้างและขาดตรงไหน

| | Kill Chain | ATT&CK |
|---|---|---|
| มอง | ลำดับขั้นของการโจมตี | รายการเทคนิคโดยละเอียด |
| เหมาะกับ | อธิบายภาพรวม | วางการตรวจจับและทดสอบ |

## สรุป

- แรงจูงใจบอกชนิดผู้โจมตี
- Intelligence ต้องนำไปใช้ได้ TTP ทนกว่า IOC
