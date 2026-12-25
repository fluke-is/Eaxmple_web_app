---
title_th: Process, Service และการอัปเดตใน Linux
title_en: Linux Processes, Services and Updates
summary_th: ดูว่าอะไรกำลังรันและเปิด port อยู่ จัดการ service ด้วย systemctl อัปเดตแพ็กเกจ และตรวจ cron ที่ผู้โจมตีใช้ฝังตัว
minutes: 13
level: beginner
quiz: [lw-011, lw-012, lw-013]
---
## เรียนจบบทนี้คุณจะ

- หา process และ port ที่ผิดปกติได้
- เปิดปิด service ได้
- อัปเดตระบบอย่างถูกวิธีได้

## ดู process

```bash
ps aux                 # ทุก process
ps aux | grep ssh      # กรองหา ssh
top                    # ดูสด กด q เพื่อออก
```

คอลัมน์ที่ควรดู

| คอลัมน์ | บอกอะไร |
|---|---|
| USER | รันด้วยสิทธิ์ใคร |
| PID | หมายเลข |
| %CPU | ใช้ CPU เท่าไร |
| COMMAND | คำสั่งและที่อยู่ไฟล์ |

สัญญาณน่าสงสัย เช่น โปรแกรมที่รันจาก `/tmp`, ใช้ CPU เต็มตลอด (อาจเป็นการขุดเหรียญ) หรือ web server ที่เปิด shell

## หยุด process

```bash
kill 1234        # ขอให้ปิดตัวเอง (SIGTERM)
kill -9 1234     # บังคับปิด (SIGKILL)
```

ในงานจริง **อย่ารีบ kill** process ที่น่าสงสัย ให้เก็บข้อมูลหรือแยกเครื่องตามแผน incident response ก่อน

## ดู port

```bash
sudo ss -tulpn
```

| ตัวเลือก | ความหมาย |
|---|---|
| t, u | TCP, UDP |
| l | กำลังรอรับ |
| p | process ใด |
| n | แสดงเป็นตัวเลข |

`127.0.0.1:5432` รับเฉพาะจากเครื่องตัวเอง ส่วน `0.0.0.0:5432` รับจากทุกที่ ฐานข้อมูลที่เปิดแบบหลังโดยไม่ตั้งใจเป็นความผิดพลาดที่พบบ่อย

## จัดการ service

Linux ส่วนใหญ่ใช้ **systemd**

```bash
systemctl status ssh
sudo systemctl stop ssh
sudo systemctl disable ssh        # ไม่ให้เริ่มเองตอนเปิดเครื่อง
systemctl list-units --type=service --state=running
```

`stop` หยุดตอนนี้ ส่วน `disable` กันไม่ให้เริ่มครั้งหน้า ต้องการทั้งสองให้ใช้ `disable --now`

ชื่อ service ต่างกันตาม distribution เช่น `ssh` บน Ubuntu และ `sshd` บน Fedora

> อย่าหยุด SSH บนเครื่องที่คุณกำลังต่อผ่าน SSH อยู่

## อัปเดต

```bash
sudo apt update          # โหลดรายการล่าสุด ยังไม่ติดตั้ง
apt list --upgradable
sudo apt upgrade         # ติดตั้ง
```

ใช้แพ็กเกจจากแหล่งทางการซึ่งมีลายเซ็นให้ตรวจ ส่วนระบบจริงควรทดสอบก่อน

## งานตามเวลา

**cron** รันคำสั่งตามเวลา ผู้โจมตีใช้ให้มัลแวร์กลับมา

```bash
crontab -l               # งานของฉัน
ls -la /etc/cron.d /etc/cron.daily
systemctl list-timers    # แบบใหม่ของ systemd
```

```text
┌ นาที  ┌ ชั่วโมง  ┌ วันที่  ┌ เดือน  ┌ วันในสัปดาห์
30      2         *        *        *      /opt/backup.sh
```

ตัวอย่างนี้รันทุกวันเวลา 02:30

## สรุป

- `ps` ดูว่าอะไรรัน `ss` ดูว่าอะไรเปิด `systemctl` จัดการ service
- ปิดสิ่งที่ไม่ใช้ เพราะทุก service คือทางเข้าเพิ่มหนึ่งทาง
