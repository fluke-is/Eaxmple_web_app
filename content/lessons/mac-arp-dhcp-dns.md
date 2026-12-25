---
title_th: MAC, ARP, DHCP และ DNS ทำงานร่วมกันอย่างไร
title_en: How MAC, ARP, DHCP and DNS Work Together
summary_th: ตามรอยเครื่องที่เพิ่งต่อเครือข่าย ตั้งแต่ขอ IP จาก DHCP หา MAC ด้วย ARP จนแปลงชื่อเว็บด้วย DNS พร้อมการโจมตีที่พบบ่อยและวิธีป้องกัน
minutes: 15
level: beginner
quiz: [cc-d4-006, cc-d4-007, cc-d4-008, net-001, net-014]
sources:
  - { name: "RFC 826: Address Resolution Protocol", url: "https://www.rfc-editor.org/rfc/rfc826" }
  - { name: "RFC 2131: Dynamic Host Configuration Protocol", url: "https://www.rfc-editor.org/rfc/rfc2131" }
  - { name: "RFC 1034: Domain Names", url: "https://www.rfc-editor.org/rfc/rfc1034" }
---
## เรียนจบบทนี้คุณจะ

- บอกได้ว่าเมื่อไรใช้ DHCP, ARP และ DNS
- หาสาเหตุเบื้องต้นเมื่อเน็ตใช้ไม่ได้
- รู้จักการโจมตีที่อาศัยบริการทั้งสามนี้

## MAC address

**MAC address** เป็นหมายเลขของการ์ดเครือข่าย ยาว 48 bit เช่น `3C:22:FB:1A:9E:07` ใช้ส่งข้อมูลภายใน LAN เดียวกัน

| | MAC | IP |
|---|---|---|
| ชั้น OSI | 2 | 3 |
| ใช้ที่ไหน | ใน LAN | ข้ามเครือข่าย |
| เปรียบกับ | เลขบัตรประชาชน | ที่อยู่ปัจจุบัน |

MAC ปลอมแปลงได้ จึงไม่ควรใช้เป็นหลักฐานยืนยันตัวตนเพียงอย่างเดียว

## ลำดับเหตุการณ์เมื่อต่อเครือข่าย

### 1. DHCP: ขอค่าตั้งต้น

เครื่องใหม่ยังไม่มี IP จึงถามทั้งวงว่าใครแจก IP ได้บ้าง ขั้นตอนมี 4 จังหวะ จำว่า **DORA**

1. **Discover** เครื่องถามหา DHCP server
2. **Offer** server เสนอ IP
3. **Request** เครื่องขอใช้ IP นั้น
4. **Acknowledge** server ยืนยัน

สิ่งที่ได้มาคือ IP address, subnet mask, default gateway และ DNS server

**Default gateway** คือ router ที่เครื่องจะส่งข้อมูลไปหาเมื่อปลายทางอยู่นอกเครือข่ายตัวเอง

### 2. DNS: แปลงชื่อเป็น IP

คนจำชื่อ เครื่องใช้ตัวเลข **DNS** จึงแปลง `example.com` เป็น IP address

| Record | ใช้ทำอะไร |
|---|---|
| A | ชื่อเป็น IPv4 |
| AAAA | ชื่อเป็น IPv6 |
| MX | บอก mail server ของโดเมน |
| CNAME | ชื่อเล่นที่ชี้ไปอีกชื่อ |
| TXT | ข้อความ เช่น ค่ายืนยันอีเมล SPF |

### 3. ARP: หา MAC จาก IP

ก่อนส่ง frame ออกไป เครื่องต้องรู้ MAC ของเครื่องถัดไป จึงถามทั้งวงว่า "ใครใช้ IP 192.168.1.1 บอก MAC มาด้วย" แล้วจำคำตอบไว้ใน ARP cache

> ถ้าปลายทางอยู่นอกเครือข่าย เครื่องจะถามหา MAC ของ **default gateway** ไม่ใช่ของ server ปลายทาง

## จำให้แม่น

| ถามหาอะไร | ใช้ |
|---|---|
| ขอ IP ให้เครื่อง | **DHCP** |
| มีชื่อ อยากได้ IP | **DNS** |
| มี IP อยากได้ MAC | **ARP** |

## การโจมตีและการป้องกัน

| การโจมตี | เกิดอะไรขึ้น | ป้องกันอย่างไร |
|---|---|---|
| **Rogue DHCP** | มีเครื่องแปลกปลอมแจก gateway ปลอม | DHCP snooping บน switch |
| **ARP spoofing** | ผู้โจมตีอ้างว่าเป็น gateway แล้วแอบอยู่ตรงกลาง | Dynamic ARP Inspection, ใช้การเข้ารหัส |
| **DNS poisoning** | DNS ตอบ IP ปลอม พาไปเว็บหลอก | DNSSEC, ใช้ resolver ที่เชื่อถือได้ |

ARP spoofing มักนำไปสู่ **on-path attack** (ชื่อเดิม man-in-the-middle) ผู้โจมตีแทรกกลางการสื่อสาร การใช้ HTTPS ช่วยลดความเสียหาย เพราะข้อมูลถูกเข้ารหัสอยู่

## ลองทำ

```bash
# Windows
ipconfig /all
arp -a
nslookup example.com

# macOS / Linux
arp -a              # หรือ ip neigh บน Linux
nslookup example.com
```

หา MAC ของ default gateway คุณจากผลของ `arp -a`

## สรุป

- DHCP ให้ค่าตั้งต้น, DNS แปลงชื่อเป็น IP, ARP แปลง IP เป็น MAC
- ทั้งสามออกแบบมาในยุคที่ไว้ใจกัน จึงถูกปลอมได้ถ้าไม่มีมาตรการเสริม
