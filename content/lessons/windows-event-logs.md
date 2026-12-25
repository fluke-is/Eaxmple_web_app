---
title_th: อ่าน Windows Event Log แบบ SOC
title_en: Reading Windows Event Logs
summary_th: จำ Event ID สำคัญ เช่น 4624, 4625, 4720 และ 1102 อ่าน logon type และฝึกเรียงเหตุการณ์เพื่อหาบัญชีที่ถูกยึดบน Windows
minutes: 16
level: intermediate
quiz: [lw-024, lw-025, lw-026]
sources:
  - { name: "Microsoft: Windows security auditing events", url: "https://learn.microsoft.com/windows/security/threat-protection/auditing/security-auditing-overview" }
---
## เรียนจบบทนี้คุณจะ

- เปิดและกรอง event log ได้
- จำ Event ID ที่ใช้บ่อยได้
- สร้างไทม์ไลน์ของเหตุการณ์ได้

## Log หลัก

| Log | เก็บอะไร |
|---|---|
| **Security** | ล็อกอิน สิทธิ์ บัญชี |
| **System** | service และ driver |
| **Application** | โปรแกรม |
| **PowerShell/Operational** | การใช้ PowerShell |

เปิดด้วย Event Viewer หรือ PowerShell แบบผู้ดูแลระบบ

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 20
```

## Event ID ที่ควรจำ

| ID | ความหมาย | ทำไมสำคัญ |
|---|---|---|
| **4624** | ล็อกอินสำเร็จ | ใครเข้าเมื่อใด |
| **4625** | ล็อกอินล้มเหลว | การเดารหัส |
| **4672** | ได้สิทธิ์พิเศษตอนล็อกอิน | บัญชีสิทธิ์สูง |
| **4688** | สร้าง process ใหม่ | โปรแกรมใดรัน |
| **4720** | สร้างบัญชี | ทางกลับของผู้โจมตี |
| **4732** | เพิ่มสมาชิกกลุ่ม local | เพิ่มเข้า Administrators |
| **4740** | บัญชีถูกล็อก | เดารหัสหรือรหัสเก่าค้าง |
| **7045** | ติดตั้ง service ใหม่ (System log) | persistence |
| **1102** | Security log ถูกล้าง | ซ่อนร่องรอย |

บาง event ต้องเปิดการบันทึกก่อน เช่น 4688 และควรเปิดให้เก็บ command line ด้วย

## Logon type

Event 4624 และ 4625 มีช่อง **Logon Type** บอกว่าเข้ามาทางใด

| Type | ความหมาย |
|---|---|
| 2 | นั่งหน้าเครื่อง |
| 3 | ผ่านเครือข่าย เช่น เปิดไฟล์แชร์ |
| 5 | Service |
| 7 | ปลดล็อกหน้าจอ |
| 10 | Remote Desktop |

Type 10 จาก IP ภายนอกตอนตีสองควรตรวจทันที

## ฝึกอ่านไทม์ไลน์

```text
02:14:03  4625  user=svc_backup  type=10  src=203.0.113.50
02:14:05  4625  user=svc_backup  type=10  src=203.0.113.50
02:14:09  4624  user=svc_backup  type=10  src=203.0.113.50
02:15:30  4720  new account=helpdesk7   by=svc_backup
02:15:41  4732  helpdesk7 added to Administrators
02:18:12  7045  new service: C:\Windows\Temp\upd.exe
02:20:00  1102  audit log cleared
```

**อ่านได้ว่า**

1. เดารหัสของ `svc_backup` ผ่าน Remote Desktop แล้วเข้าได้
2. สร้างบัญชีใหม่และเพิ่มเป็นผู้ดูแล
3. ติดตั้ง service จากโฟลเดอร์ Temp
4. ล้าง log

**จุดผิดปกติ:** service account ไม่ควรล็อกอินผ่าน Remote Desktop เลย กฎตรวจจับข้อนี้ข้อเดียวจะเตือนได้ตั้งแต่ 02:14

ถ้า log ถูกล้าง เรายังเห็นเหตุการณ์ก่อนหน้านั้นได้ไหม ได้ ถ้าส่งไปเก็บที่ SIEM แบบทันที

## แปลงเป็นกฎตรวจจับ

| กฎ | ความเสี่ยงที่จะแจ้งผิด |
|---|---|
| 4625 เกิน 10 ครั้งใน 5 นาที แล้วตามด้วย 4624 | ผู้ใช้ลืมรหัส |
| 1102 ทุกครั้ง | ต่ำมาก |
| 4732 กับกลุ่ม Administrators | งานของ IT ให้เทียบกับใบงาน |

## Sysmon

**Sysmon** ของ Sysinternals เพิ่มรายละเอียด เช่น การเชื่อมต่อเครือข่ายและค่า hash ของโปรแกรม SOC หลายแห่งใช้ควบคู่กับ event log ปกติ

## สรุป

- 4625 ตามด้วย 4624, แล้ว 4720 และ 4732 คือเรื่องราวของการยึดเครื่อง
- ดู logon type และถามว่าบัญชีนี้ควรทำแบบนี้ไหม
