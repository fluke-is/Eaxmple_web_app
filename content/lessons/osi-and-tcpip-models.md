---
title_th: OSI Model และ TCP/IP Model
title_en: The OSI and TCP/IP Models
summary_th: เข้าใจ OSI 7 ชั้นและ TCP/IP 4 ชั้นด้วยตัวอย่างจริง รู้ว่าแต่ละชั้นทำอะไร มีอุปกรณ์และการโจมตีแบบใด พร้อมวิธีจำสำหรับสอบ
minutes: 15
level: beginner
quiz: [cc-d4-002, cc-d4-003, cc-d4-001, net-002, net-012]
sources:
  - { name: "RFC 1122: Requirements for Internet Hosts", url: "https://www.rfc-editor.org/rfc/rfc1122" }
---
## เรียนจบบทนี้คุณจะ

- เรียงชั้นของ OSI ได้ครบ 7 ชั้น และบอกหน้าที่ของแต่ละชั้น
- จับคู่ OSI กับ TCP/IP ได้
- ใช้ชั้นของ OSI ช่วยหาจุดที่มีปัญหาได้

## ทำไมต้องแบ่งเป็นชั้น

การส่งข้อมูลมีงานหลายอย่าง ตั้งแต่สัญญาณไฟฟ้าจนถึงหน้าเว็บ การแบ่งเป็นชั้นทำให้แต่ละชั้นรับผิดชอบงานเดียว และคนทำงานพูดภาษาเดียวกัน เช่น "ปัญหาอยู่ที่ Layer 3" แปลว่าให้ดูเรื่อง IP และ routing

## OSI 7 ชั้น

| ชั้น | ชื่อ | หน้าที่ | ตัวอย่าง | หน่วยข้อมูล |
|---|---|---|---|---|
| 7 | Application | บริการที่โปรแกรมใช้ | HTTP, DNS, SMTP | data |
| 6 | Presentation | แปลงรูปแบบ เข้ารหัส บีบอัด | รูปแบบ JPEG, การเข้ารหัสข้อมูล | data |
| 5 | Session | เปิด ดูแล และปิดการสนทนา | การจัดการ session | data |
| 4 | Transport | ส่งระหว่างโปรแกรมด้วย port | TCP, UDP | segment / datagram |
| 3 | Network | ที่อยู่ IP และเลือกเส้นทาง | IP, ICMP, router | packet |
| 2 | Data Link | ส่งใน LAN เดียวกันด้วย MAC | Ethernet, switch | frame |
| 1 | Physical | สัญญาณ สาย คลื่น | สาย LAN, ไฟเบอร์, hub | bit |

**วิธีจำจากชั้น 7 ลงมา 1:** All People Seem To Need Data Processing

**วิธีจำจากชั้น 1 ขึ้นไป 7:** Please Do Not Throw Sausage Pizza Away

## TCP/IP 4 ชั้น

อินเทอร์เน็ตจริงใช้ TCP/IP ซึ่งรวมบางชั้นเข้าด้วยกัน

| TCP/IP | เทียบกับ OSI |
|---|---|
| Application | 5, 6, 7 |
| Transport | 4 |
| Internet | 3 |
| Link (บางตำราเรียก Network Access) | 1, 2 |

## การห่อข้อมูล (Encapsulation)

เมื่อส่งข้อมูล แต่ละชั้นใส่ส่วนหัว (header) ของตัวเองเพิ่มเข้าไป เหมือนใส่ซองซ้อนซอง ฝั่งรับจะแกะออกทีละชั้น เรียกว่า decapsulation

```text
ชั้น 7   [ ข้อมูล ]
ชั้น 4   [ TCP | ข้อมูล ]                    segment
ชั้น 3   [ IP | TCP | ข้อมูล ]               packet
ชั้น 2   [ Ethernet | IP | TCP | ข้อมูล ]    frame
ชั้น 1   0101101001...                       bit
```

## มุมความปลอดภัยในแต่ละชั้น

| ชั้น | ตัวอย่างการโจมตี | ตัวอย่างการป้องกัน |
|---|---|---|
| 7 | SQL injection, phishing | web application firewall, อบรมผู้ใช้ |
| 4 | SYN flood | firewall, จำกัดอัตราการเชื่อมต่อ |
| 3 | ปลอม IP ต้นทาง (IP spoofing) | กรอง packet ที่ router |
| 2 | ARP spoofing | ฟีเจอร์ป้องกันบน switch, แบ่ง VLAN |
| 1 | ตัดสาย แอบเสียบสาย | ล็อกห้องและตู้อุปกรณ์ |

## ใช้หาปัญหาจริง

ไล่จากชั้นล่างขึ้นบน

1. ไฟที่ช่องเสียบสายติดไหม (ชั้น 1)
2. เครื่องได้ IP ไหม และ ping router ได้ไหม (ชั้น 2-3)
3. ping IP ภายนอกได้ไหม (ชั้น 3)
4. เปิดเว็บด้วยชื่อได้ไหม ถ้าไม่ได้แต่ ping IP ได้ ให้สงสัย DNS (ชั้น 7)

## กับดักในข้อสอบ

- **MAC กับ IP:** MAC อยู่ชั้น 2 ใช้ใน LAN เดียวกัน ส่วน IP อยู่ชั้น 3 ใช้ข้ามเครือข่าย
- **Port number อยู่ชั้น 4** ไม่ใช่ชั้น 7
- ถ้าโจทย์ถามจำนวนชั้น OSI มี 7 ส่วน TCP/IP มี 4

## สรุป

- ชั้น 1-3 พาข้อมูลไปถึงเครื่อง ชั้น 4 พาไปถึงโปรแกรม ชั้น 5-7 เป็นเรื่องของโปรแกรม
- คำใบ้ในโจทย์: *routing, logical address* = ชั้น 3, *MAC, frame, switch* = ชั้น 2, *port, reliable delivery* = ชั้น 4
