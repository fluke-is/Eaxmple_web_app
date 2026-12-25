---
title_th: TCP, UDP และ Port ที่ต้องรู้
title_en: TCP, UDP and Common Ports
summary_th: ความต่างของ TCP และ UDP ขั้นตอน three-way handshake พร้อมตาราง port สำคัญ และคู่โปรโตคอลที่ปลอดภัยกับไม่ปลอดภัยที่ออกสอบบ่อย
minutes: 14
level: beginner
quiz: [net-006, net-007, net-008, cc-d4-009, net-013]
sources:
  - { name: "RFC 9293: Transmission Control Protocol", url: "https://www.rfc-editor.org/rfc/rfc9293" }
  - { name: "RFC 768: User Datagram Protocol", url: "https://www.rfc-editor.org/rfc/rfc768" }
  - { name: "IANA Port Number Registry", url: "https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml" }
---
## เรียนจบบทนี้คุณจะ

- เลือกได้ว่างานแบบใดใช้ TCP หรือ UDP
- อธิบาย three-way handshake ได้
- จำ port สำคัญ และรู้ว่าโปรโตคอลใดควรเลิกใช้

## Port คืออะไร

IP พาข้อมูลมาถึงเครื่อง ส่วน **port** พาไปถึงโปรแกรมที่ถูกต้อง ถ้า IP คือที่อยู่ของตึก port ก็คือเลขห้อง

Port มีตั้งแต่ 0 ถึง 65535

| ช่วง | ชื่อ |
|---|---|
| 0-1023 | Well-known ports |
| 1024-49151 | Registered ports |
| 49152-65535 | Dynamic / ephemeral ports |

## TCP กับ UDP

| | TCP | UDP |
|---|---|---|
| สร้างการเชื่อมต่อก่อน | ใช่ | ไม่ |
| ยืนยันว่าถึงครบและเรียงลำดับ | ใช่ | ไม่ |
| ภาระในการส่ง | มากกว่า | น้อยกว่า |
| เหมาะกับ | เว็บ อีเมล ส่งไฟล์ | โทรผ่านเน็ต วิดีโอสด DNS ทั่วไป |

TCP เหมือนส่งพัสดุลงทะเบียน ส่วน UDP เหมือนพูดผ่านวิทยุ หลุดคำหนึ่งก็พูดต่อ

## Three-way handshake

```text
Client  ── SYN ─────────▶  Server     ขอเชื่อมต่อ
Client  ◀── SYN-ACK ─────  Server     รับทราบ และขอเชื่อมต่อกลับ
Client  ── ACK ─────────▶  Server     รับทราบ เริ่มส่งข้อมูลได้
```

**SYN flood** คือการส่ง SYN จำนวนมากแล้วไม่ตอบ ACK ทำให้ server ค้างรอจนรับคนอื่นไม่ได้ เป็นการโจมตีแบบ denial-of-service (DoS) ซึ่งกระทบ **availability**

## Port ที่ควรจำ

| Port | โปรโตคอล | ใช้ทำอะไร | ปลอดภัยไหม |
|---|---|---|---|
| 20, 21 | FTP | ส่งไฟล์ | ไม่เข้ารหัส |
| 22 | SSH / SFTP | ควบคุมเครื่องและส่งไฟล์ | เข้ารหัส |
| 23 | Telnet | ควบคุมเครื่อง | ไม่เข้ารหัส |
| 25 | SMTP | ส่งอีเมลระหว่าง server | ไม่เข้ารหัสโดยพื้นฐาน |
| 53 | DNS | แปลงชื่อเป็น IP | ไม่เข้ารหัสโดยพื้นฐาน |
| 67, 68 | DHCP | แจก IP | ไม่เข้ารหัส |
| 80 | HTTP | เว็บ | ไม่เข้ารหัส |
| 443 | HTTPS | เว็บ | เข้ารหัสด้วย TLS |
| 389 / 636 | LDAP / LDAPS | ค้นข้อมูลผู้ใช้ในองค์กร | 636 เข้ารหัส |
| 445 | SMB | แชร์ไฟล์ใน Windows | ไม่ควรเปิดสู่อินเทอร์เน็ต |
| 3389 | RDP | รีโมตหน้าจอ Windows | ไม่ควรเปิดสู่อินเทอร์เน็ต |

## เปลี่ยนจากไม่ปลอดภัยเป็นปลอดภัย

| เลิกใช้ | ใช้แทน |
|---|---|
| Telnet (23) | SSH (22) |
| HTTP (80) | HTTPS (443) |
| FTP (21) | SFTP (22) หรือ FTPS |
| LDAP (389) | LDAPS (636) |

> คำใบ้ในข้อสอบ: เจอคำว่า *plaintext* หรือ *cleartext* แปลว่าข้อมูลไม่เข้ารหัส คำตอบมักเป็นการเปลี่ยนไปใช้โปรโตคอลที่เข้ารหัส

## ลองทำ

ดู port ที่เครื่องตัวเองกำลังเปิดอยู่

```bash
netstat -an        # Windows / macOS
ss -tuln           # Linux
```

> สแกน port ได้เฉพาะเครื่องของคุณเอง หรือระบบที่ได้รับอนุญาตเป็นลายลักษณ์อักษรเท่านั้น

## สรุป

- TCP เน้นครบและเรียงลำดับ ส่วน UDP เน้นเบาและทันเวลา
- Handshake: SYN, SYN-ACK, ACK
- เห็น Telnet, FTP หรือ HTTP ในโจทย์ ให้นึกถึงความเสี่ยงที่ข้อมูลถูกดักอ่าน
