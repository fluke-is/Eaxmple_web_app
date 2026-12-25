---
title_th: Firewall, IDS/IPS และ VPN
title_en: Firewalls, IDS/IPS and VPNs
summary_th: เข้าใจ firewall แบบกรองตาม port และตามแอป แยก IDS กับ IPS ให้ขาด รู้จัก VPN แบบ remote access และ site-to-site พร้อมหลัก default deny
minutes: 15
level: beginner
quiz: [cc-d4-010, cc-d4-011, cc-d4-012, cc-d4-031, cc-d4-032, cc-d4-033]
sources:
  - { name: "NIST SP 800-41 Rev. 1: Guidelines on Firewalls", url: "https://csrc.nist.gov/pubs/sp/800/41/r1/final" }
  - { name: "NIST SP 800-94: Intrusion Detection and Prevention Systems", url: "https://csrc.nist.gov/pubs/sp/800/94/final" }
---
## เรียนจบบทนี้คุณจะ

- อ่านกฎ firewall ง่าย ๆ ได้
- แยก IDS กับ IPS ได้ทันที
- เลือกชนิด VPN ให้เหมาะกับงานได้

## Firewall

**Firewall** อนุญาตหรือปิดกั้น traffic ตามกฎ ตัวอย่างกฎ

| ลำดับ | ต้นทาง | ปลายทาง | Port | ผล |
|---|---|---|---|---|
| 1 | ทุกที่ | web server | TCP 443 | Allow |
| 2 | วงผู้ดูแลระบบ | web server | TCP 22 | Allow |
| 3 | ทุกที่ | ทุกที่ | ทั้งหมด | **Deny** |

Firewall ส่วนใหญ่อ่านกฎจากบนลงล่างและใช้กฎแรกที่ตรง กฎสุดท้ายคือ **default deny** (หรือ implicit deny) หมายถึงสิ่งใดไม่ได้อนุญาตไว้ให้ปิดกั้นทั้งหมด

### ชนิดของ firewall

| ชนิด | ดูอะไร |
|---|---|
| Packet filtering | IP, port, โปรโตคอล ทีละ packet |
| Stateful | จำสถานะการเชื่อมต่อด้วย จึงรู้ว่า packet นี้เป็นคำตอบของคำขอเดิม |
| Application / next-generation (NGFW) | รู้ว่าเป็นแอปอะไร และตรวจเนื้อหาได้ |
| Web application firewall (WAF) | ป้องกันเว็บโดยเฉพาะ เช่น SQL injection |

**Port filtering เทียบกับ application filtering:** ถ้าอนุญาต port 443 firewall แบบดู port จะปล่อยทุกอย่างที่วิ่งบน 443 แม้เป็นมัลแวร์ ส่วนแบบดูแอปแยกได้ว่าใช่การใช้เว็บปกติหรือไม่

## IDS กับ IPS

| | IDS | IPS |
|---|---|---|
| ชื่อเต็ม | Intrusion **Detection** System | Intrusion **Prevention** System |
| ทำอะไร | ตรวจพบแล้วแจ้งเตือน | ตรวจพบแล้วปิดกั้น |
| ตำแหน่ง | มักรับสำเนาของ traffic | ขวางอยู่บนเส้นทาง (inline) |
| ความเสี่ยง | เตือนแล้วไม่มีคนดู | ปิดกั้นผิดจนกระทบงานจริง |

การตรวจจับมีสองแนวหลัก

- **Signature-based** เทียบกับรูปแบบการโจมตีที่รู้จัก แม่นยำ แต่พลาดของใหม่
- **Anomaly-based** เทียบกับพฤติกรรมปกติ เจอของใหม่ได้ แต่แจ้งผิดบ่อยกว่า

คำที่ต้องรู้: **false positive** คือแจ้งเตือนทั้งที่ไม่มีภัย ส่วน **false negative** คือมีภัยแต่ไม่แจ้ง ซึ่งมักอันตรายกว่า

## VPN

**VPN (Virtual Private Network)** สร้างอุโมงค์ที่เข้ารหัสผ่านเครือข่ายที่ไม่น่าไว้ใจ

| ชนิด | เชื่อมอะไร | ตัวอย่าง |
|---|---|---|
| Remote access | ผู้ใช้หนึ่งคนกับองค์กร | พนักงานทำงานจากบ้าน |
| Site-to-site | เครือข่ายกับเครือข่าย | สาขากับสำนักงานใหญ่ |

- **Full tunnel** ส่ง traffic ทั้งหมดผ่าน VPN
- **Split tunnel** ส่งเฉพาะ traffic ขององค์กร ส่วนที่เหลือออกอินเทอร์เน็ตตรง เร็วกว่า แต่องค์กรมองไม่เห็นส่วนนั้น

VPN ปกป้องข้อมูล **ระหว่างทาง** เท่านั้น ถ้าเครื่องติดมัลแวร์หรือรหัสผ่านถูกขโมย VPN อาจพาผู้โจมตีเข้าองค์กรได้ จึงควรใช้คู่กับ MFA

## กับดักในข้อสอบ

- โจทย์บอกว่า *alerts but does not block* คือ IDS ส่วน *drops, blocks, inline* คือ IPS
- Firewall, IDS และ VPN เป็น **technical control**

## สรุป

- Firewall ใช้กฎ และควรจบด้วย default deny
- IDS เตือน ส่วน IPS ปิดกั้น
- VPN เข้ารหัสระหว่างทาง ไม่ได้แปลว่าเครื่องปลายทางปลอดภัย
