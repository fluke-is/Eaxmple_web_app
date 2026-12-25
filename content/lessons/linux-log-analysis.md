---
title_th: อ่าน Log บน Linux เพื่อหาผู้บุกรุก
title_en: Linux Log Analysis
summary_th: ใช้ journalctl, grep, awk, sort และ uniq หาการเดารหัส SSH จาก log ฝึกตั้งคำถามแบบนักวิเคราะห์ SOC พร้อมข้อมูลตัวอย่างและเฉลย
minutes: 18
level: intermediate
quiz: [lw-014, lw-015, lw-016]
---
## เรียนจบบทนี้คุณจะ

- รู้ว่า log สำคัญอยู่ที่ไหน
- สรุปข้อมูลจาก log ด้วยคำสั่งบรรทัดเดียวได้
- เล่าเรื่องการโจมตีจาก log ได้

## Log อยู่ที่ไหน

| ที่ | เก็บอะไร |
|---|---|
| `/var/log/auth.log` | การล็อกอินและ sudo (Debian, Ubuntu) |
| `/var/log/secure` | แบบเดียวกันบน RHEL, Fedora |
| `/var/log/syslog` | ระบบทั่วไป |
| `/var/log/nginx/access.log` | คำขอของเว็บ |
| `journalctl` | log ของ systemd |

ระบบใหม่บางรุ่นเก็บใน journal อย่างเดียว ถ้าไม่พบไฟล์ให้ใช้

```bash
sudo journalctl -u ssh --since "1 hour ago"
```

## เครื่องมือ

| คำสั่ง | ทำอะไร |
|---|---|
| `grep "คำ"` | เลือกบรรทัดที่มีคำนั้น |
| `grep -v "คำ"` | ตัดบรรทัดที่มีคำนั้นออก |
| `grep -c "คำ"` | นับบรรทัด |
| `awk '{print $1}'` | เลือกคอลัมน์ |
| `sort` | เรียง |
| `uniq -c` | นับตัวซ้ำที่อยู่ติดกัน จึงต้อง `sort` ก่อน |
| `tail -f` | ดูบรรทัดใหม่แบบสด |

## ฝึกกับข้อมูลตัวอย่าง

สร้างไฟล์นี้ (IP ในตัวอย่างเป็นช่วงที่สงวนไว้สำหรับเอกสาร)

```bash
cat > auth-sample.log << 'EOF'
Dec 25 02:10:01 web1 sshd[901]: Failed password for root from 203.0.113.50 port 50122 ssh2
Dec 25 02:10:03 web1 sshd[901]: Failed password for root from 203.0.113.50 port 50122 ssh2
Dec 25 02:10:06 web1 sshd[905]: Failed password for invalid user admin from 203.0.113.50 port 50130 ssh2
Dec 25 02:10:09 web1 sshd[907]: Failed password for ann from 203.0.113.50 port 50140 ssh2
Dec 25 02:10:12 web1 sshd[909]: Accepted password for ann from 203.0.113.50 port 50151 ssh2
Dec 25 02:11:40 web1 sudo: ann : TTY=pts/0 ; PWD=/home/ann ; USER=root ; COMMAND=/usr/sbin/useradd support2
Dec 25 08:30:15 web1 sshd[990]: Failed password for bob from 198.51.100.7 port 41000 ssh2
Dec 25 08:30:22 web1 sshd[990]: Accepted password for bob from 198.51.100.7 port 41000 ssh2
EOF
```

### คำถาม 1: IP ใดล็อกอินผิดมากที่สุด

```bash
grep "Failed password" auth-sample.log \
  | grep -oE "from [0-9.]+" | awk '{print $2}' \
  | sort | uniq -c | sort -rn
```

ผล

```text
      4 203.0.113.50
      1 198.51.100.7
```

### คำถาม 2: IP นั้นเข้าสำเร็จไหม

```bash
grep "Accepted" auth-sample.log | grep "203.0.113.50"
```

พบว่าเข้าสำเร็จด้วยบัญชี `ann`

### คำถาม 3: เข้ามาแล้วทำอะไร

```bash
grep "COMMAND" auth-sample.log
```

ใช้ sudo สร้างบัญชี `support2` ซึ่งน่าจะเป็นทางกลับเข้ามา

## เล่าเป็นเรื่อง

> เวลา 02:10 IP 203.0.113.50 ลองรหัสผ่านกับ root, admin และ ann แล้วเข้าด้วยบัญชี ann ได้ อีก 88 วินาทีต่อมาใช้ sudo สร้างบัญชี support2 คาดว่าบัญชี ann ถูกยึดและผู้โจมตีสร้างทางกลับไว้

bob ผิดหนึ่งครั้งแล้วเข้าได้ในเวลาทำงาน **น่าจะ** เป็นการพิมพ์ผิด แต่ควรดูว่า IP นั้นเป็นของที่ใช้ประจำไหม

รายงานที่ดีแยก **สิ่งที่เห็นใน log** ออกจาก **สิ่งที่คาดเดา**

## ขั้นต่อไปตามแผน

1. แยกเครื่องหรือตัด session ของ ann
2. ปิดบัญชี ann และ support2 โดยยังไม่ลบ
3. เก็บ log ไว้เป็นหลักฐาน
4. หาว่า IP เดียวกันไปเครื่องอื่นด้วยไหม

ป้องกันครั้งหน้า: ใช้ SSH key แทนรหัสผ่าน ปิด root login จำกัด IP และบังคับ MFA

## สรุป

- สูตรที่ใช้บ่อย: `grep`, `awk`, `sort`, `uniq -c`, `sort -rn`
- ล็อกอินผิดหลายครั้งแล้วสำเร็จจาก IP เดียวกัน ต้องตรวจเสมอ
