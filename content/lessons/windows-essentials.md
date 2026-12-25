---
title_th: Windows และ PowerShell พื้นฐาน
title_en: Windows and PowerShell Essentials
summary_th: รู้จักโครงสร้าง Windows, Registry, service และจุดเริ่มอัตโนมัติ ใช้ PowerShell ตรวจ process, port และแพตช์แบบที่งานความปลอดภัยใช้จริง
minutes: 15
level: beginner
quiz: [lw-017, lw-018, lw-019, lw-020]
sources:
  - { name: "Microsoft PowerShell Documentation", url: "https://learn.microsoft.com/powershell/" }
---
## เรียนจบบทนี้คุณจะ

- รู้ที่อยู่สำคัญใน Windows
- ใช้ PowerShell ตรวจเครื่องเบื้องต้นได้
- ตรวจจุดที่มัลแวร์ใช้ฝังตัวได้

## ที่อยู่สำคัญ

| ที่ | เก็บอะไร |
|---|---|
| `C:\Windows\System32` | โปรแกรมของระบบ |
| `C:\Program Files` | โปรแกรมที่ติดตั้ง |
| `C:\Users\ชื่อ` | ไฟล์ของผู้ใช้ |
| `C:\Users\ชื่อ\AppData` | ข้อมูลของแอป ซ่อนอยู่ |
| `C:\Windows\Temp` | ไฟล์ชั่วคราว |

`svchost.exe` ของจริงอยู่ใน `System32` ถ้าเจอใน `AppData` ให้สงสัยทันที มัลแวร์ชอบใช้ชื่อเหมือนของจริงในที่อยู่ที่ผิด

## Registry

ฐานข้อมูลการตั้งค่าของ Windows

| Hive | เก็บอะไร |
|---|---|
| `HKLM` (HKEY_LOCAL_MACHINE) | ของทั้งเครื่อง |
| `HKCU` (HKEY_CURRENT_USER) | ของผู้ใช้ปัจจุบัน |

จุดที่ควรรู้คือ **Run key** ซึ่งสั่งให้โปรแกรมเริ่มตอนล็อกอิน

```powershell
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
Get-ItemProperty "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run"
```

> ดูได้ แต่อย่าแก้ registry โดยไม่สำรองและไม่เข้าใจผล

## PowerShell

คำสั่งเรียกว่า **cmdlet** ชื่อเป็น กริยา-นาม จึงเดาง่าย

| ต้องการ | คำสั่ง |
|---|---|
| ดู process | `Get-Process` |
| ดู service | `Get-Service` |
| ดูการเชื่อมต่อ | `Get-NetTCPConnection -State Listen` |
| ดูแพตช์ | `Get-HotFix` |
| ค่า hash ของไฟล์ | `Get-FileHash .\setup.exe` |
| งานตามเวลา | `Get-ScheduledTask` |
| ความช่วยเหลือ | `Get-Help Get-Process -Examples` |

PowerShell ส่ง **object** ผ่าน pipe ไม่ใช่ข้อความ จึงกรองด้วยชื่อคุณสมบัติได้

```powershell
Get-Service | Where-Object Status -eq "Running"

Get-Process |
  Sort-Object CPU -Descending |
  Select-Object -First 5 Name, Id, Path
```

จับคู่ port กับ process

```powershell
Get-NetTCPConnection -State Listen |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

## เทียบคำสั่งกับ Linux

| งาน | Linux | Windows |
|---|---|---|
| ดูไฟล์ | `ls` | `dir` หรือ `Get-ChildItem` |
| ดู process | `ps aux` | `tasklist` หรือ `Get-Process` |
| ดู port | `ss -tulpn` | `netstat -ano` |
| ดู IP | `ip addr` | `ipconfig` |
| ค้นในไฟล์ | `grep` | `Select-String` |

## จุดเริ่มอัตโนมัติที่ต้องตรวจ

1. Run key ใน registry
2. โฟลเดอร์ Startup
3. Scheduled task
4. Service

เครื่องมือ **Autoruns** ของ Microsoft Sysinternals รวมทั้งหมดไว้ในที่เดียว

## PowerShell กับผู้โจมตี

PowerShell มีในทุกเครื่องและทำได้มาก ผู้โจมตีจึงใช้แทนการนำเครื่องมือเข้ามาเอง เรียกว่า **living off the land** การใช้ PowerShell ไม่ได้แปลว่าร้าย ให้ดูบริบท เช่น

- Word เป็นตัวเปิด PowerShell
- มี `-EncodedCommand` ตามด้วยข้อความยาวที่อ่านไม่ออก
- ดาวน์โหลดไฟล์แล้วรันทันที

**Execution policy** ช่วยกันการรันสคริปต์โดยไม่ตั้งใจ แต่ Microsoft ระบุว่า **ไม่ใช่ขอบเขตความปลอดภัย** ควรเปิด script block logging ร่วมด้วย

## สรุป

- ชื่อเหมือนของจริงแต่อยู่ผิดที่ คือสัญญาณเตือน
- จำสี่จุดเริ่มอัตโนมัติ และดูว่าใครเป็นคนเปิด PowerShell
