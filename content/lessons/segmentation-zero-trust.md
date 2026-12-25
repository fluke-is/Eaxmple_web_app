---
title_th: แบ่งส่วนเครือข่าย, Defense in Depth และ Zero Trust
title_en: Segmentation, Defense in Depth and Zero Trust
summary_th: เข้าใจ VLAN, DMZ และ microsegmentation ว่าช่วยจำกัดความเสียหายอย่างไร พร้อมแนวคิด defense in depth และ Zero Trust ที่อยู่ใน outline CC ฉบับใหม่
minutes: 15
level: intermediate
quiz: [cc-d4-004, cc-d4-013, cc-d4-014, cc-d4-015, cc-d4-016, cc-d4-034, cc-d4-035, cc-d4-036]
sources:
  - { name: "NIST SP 800-207: Zero Trust Architecture", url: "https://csrc.nist.gov/pubs/sp/800/207/final" }
  - { name: "ISC2 CC Exam Outline, objective 4.2", url: "https://www.isc2.org/certifications/cc/cc-certification-exam-outline" }
---
## เรียนจบบทนี้คุณจะ

- อธิบายได้ว่าทำไมเครือข่ายแบบ "แบน" จึงอันตราย
- แยก VLAN, DMZ และ microsegmentation ได้
- อธิบายหลัก Zero Trust ได้ด้วยคำของตัวเอง

## ปัญหาของเครือข่ายแบน

**Flat network** คือเครือข่ายที่ทุกเครื่องคุยกันได้หมด ถ้าเครื่องฝ่ายบัญชีติดมัลแวร์ ผู้โจมตีกระโดดไปหา server ฐานข้อมูลได้เลย การเคลื่อนที่แบบนี้เรียกว่า **lateral movement**

**Segmentation** คือการแบ่งเครือข่ายเป็นส่วน ๆ และตั้งด่านตรวจระหว่างส่วน เหมือนประตูกันไฟในอาคาร ไม่ได้ป้องกันไฟไหม้ แต่กันไม่ให้ลามทั้งตึก

## วิธีแบ่งส่วน

| วิธี | คืออะไร | ใช้เมื่อ |
|---|---|---|
| **VLAN** | แบ่ง LAN เชิงตรรกะบน switch ชุดเดิม | แยกฝ่ายบัญชีออกจากฝ่ายการตลาด |
| **DMZ** (screened subnet) | โซนกั้นระหว่างอินเทอร์เน็ตกับเครือข่ายภายใน | วางเว็บที่คนนอกต้องเข้าถึง |
| **Firewall zones** | จัดกลุ่มตามระดับความไว้ใจ แล้วตั้งกฎระหว่างกลุ่ม | แยกโซน guest, office, server |
| **Microsegmentation** | แบ่งละเอียดถึงระดับเครื่องหรือ workload | data center และ cloud |

```text
Internet ── Firewall ── DMZ (web server)
                │
                └────── Internal
                          ├─ VLAN 10  Office
                          ├─ VLAN 20  Finance
                          └─ VLAN 30  Database
```

VLAN อย่างเดียวยังไม่พอ ต้องมีกฎควบคุม traffic ระหว่าง VLAN ด้วย ไม่อย่างนั้น router จะส่งต่อให้ทั้งหมด

## Defense in depth

**Defense in depth** คือวางการป้องกันหลายชั้นหลายชนิด ชั้นหนึ่งพลาด ชั้นอื่นยังรับไว้

ตัวอย่างการปกป้องฐานข้อมูลลูกค้า

1. นโยบายและการอบรม (administrative)
2. ประตูห้อง server ที่ใช้บัตร (physical)
3. Firewall และการแบ่งส่วน (technical)
4. MFA และสิทธิ์เท่าที่จำเป็น (technical)
5. เข้ารหัสข้อมูล และเก็บ log (technical)

ใช้ firewall สองตัวที่ตั้งค่าเหมือนกันยังไม่ใช่ตัวอย่างที่ดี เพราะพลาดแบบเดียวกันได้ ควรใช้มาตรการต่างชนิด

## Zero Trust

แนวคิดเดิมเหมือนปราสาท ข้างนอกอันตราย ข้างในไว้ใจได้ แต่วันนี้คนทำงานจากบ้าน ข้อมูลอยู่บน cloud และผู้โจมตีมักเข้ามาอยู่ข้างในแล้ว

**Zero Trust** คือไม่ไว้ใจใครเพียงเพราะอยู่ในเครือข่าย หลักสำคัญคือ

- **Never trust, always verify** ตรวจทุกคำขอ ไม่ว่ามาจากที่ใด
- **Least privilege** ให้สิทธิ์เท่าที่จำเป็น เป็นราย session
- **Assume breach** ออกแบบโดยคิดว่าผู้โจมตีอยู่ข้างในแล้ว

| | แบบเดิม (perimeter) | Zero Trust |
|---|---|---|
| ความไว้ใจ | ตามตำแหน่งในเครือข่าย | ตามตัวตน อุปกรณ์ และบริบท |
| ตรวจเมื่อไร | ตอนเข้าประตู | ทุกคำขอ |
| เมื่อถูกเจาะ | ลามได้ง่าย | จำกัดวงได้ |

Zero Trust เป็น **แนวทางออกแบบ** ไม่ใช่สินค้าชิ้นเดียวที่ซื้อมาติดตั้งแล้วจบ

## กับดักในข้อสอบ

- *Limit lateral movement, contain* ชี้ไปที่ segmentation
- *Regardless of location, every request verified* ชี้ไปที่ Zero Trust
- *Multiple layers, different types of controls* ชี้ไปที่ defense in depth

## สรุป

- Segmentation จำกัดความเสียหาย ไม่ได้ป้องกันการถูกเจาะครั้งแรก
- DMZ ไว้วางบริการที่คนนอกต้องเข้าถึง
- Zero Trust ตรวจทุกคำขอโดยไม่สนตำแหน่ง
