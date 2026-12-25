---
title_th: Hardening ทำให้ Linux และ Windows ปลอดภัยขึ้น
title_en: Operating System Hardening
summary_th: เช็กลิสต์ลดพื้นที่โจมตีบน Linux และ Windows ตั้งแต่แพตช์ บัญชี firewall, SSH ไปจนถึงการเข้ารหัสดิสก์ พร้อมวิธีตรวจว่าทำแล้วได้ผล
minutes: 13
level: intermediate
quiz: [lw-027, lw-028, lw-029]
sources:
  - { name: "CIS Benchmarks", url: "https://www.cisecurity.org/cis-benchmarks" }
---
## เรียนจบบทนี้คุณจะ

- อธิบาย attack surface ได้
- ทำ hardening พื้นฐานบนทั้งสองระบบได้
- ตรวจผลและย้อนกลับได้

## หลักคิด

**Attack surface** คือทุกจุดที่ผู้โจมตีลองเข้าได้ hardening คือการลดจุดเหล่านั้น

1. ไม่ใช้ ให้ปิดหรือถอน
2. ต้องใช้ ให้จำกัด
3. จำกัดแล้ว ให้อัปเดต
4. อัปเดตแล้ว ให้เฝ้าดู

ทำใน VM ก่อน สร้าง snapshot และเปลี่ยนทีละเรื่องเพื่อรู้ว่าอะไรทำให้พัง

## ทั้งสองระบบ

- อัปเดต OS และโปรแกรม
- เปลี่ยนรหัสเริ่มต้น ปิดบัญชีที่ไม่ใช้
- ใช้บัญชีธรรมดาทำงานประจำ
- เปิด firewall และเข้ารหัสดิสก์
- ส่ง log ไปเก็บที่อื่น
- มี backup ที่ลองกู้แล้ว

## Linux

```bash
sudo apt update && sudo apt upgrade
sudo ufw default deny incoming
sudo ufw allow 22/tcp
sudo ufw enable
sudo ufw status verbose
```

> ต่อผ่าน SSH อยู่ ต้องอนุญาต port 22 **ก่อน** เปิด ufw ไม่อย่างนั้นจะถูกตัดออก

ตั้งค่า SSH ใน `/etc/ssh/sshd_config`

```text
PermitRootLogin no
PasswordAuthentication no
```

ก่อนปิดรหัสผ่าน ต้องทดสอบว่าเข้าด้วย SSH key ได้แล้ว และเปิด session เดิมค้างไว้ ตรวจไวยากรณ์ด้วย `sudo sshd -t` ก่อนโหลดค่าใหม่

## Windows

| เรื่อง | ตรวจหรือทำ |
|---|---|
| Firewall | `Get-NetFirewallProfile` ต้องเปิดครบ |
| Antivirus | `Get-MpComputerStatus` |
| เข้ารหัสดิสก์ | BitLocker และเก็บ recovery key ไว้ที่ปลอดภัย |
| SMBv1 | ต้องปิด เป็นโปรโตคอลเก่าที่ WannaCry ใช้แพร่ |
| Remote Desktop | ปิดถ้าไม่ใช้ ถ้าใช้ให้ผ่าน VPN และ MFA |

```powershell
Get-NetFirewallProfile | Select-Object Name, Enabled
Get-WindowsOptionalFeature -Online -FeatureName SMB1Protocol
```

ในองค์กรตั้งผ่าน Group Policy หรือเครื่องมือจัดการอุปกรณ์ ไม่ทำทีละเครื่อง

## ใช้ baseline สำเร็จรูป

**CIS Benchmarks** และ **Microsoft security baselines** บอกค่าแนะนำพร้อมเหตุผล ให้ปรับตามงาน ข้อที่ทำไม่ได้ให้บันทึกเหตุผลและ compensating control

## ตรวจว่าได้ผล

- สแกน port จาก **อีกเครื่องของคุณเอง** ก่อนและหลัง
- ทดสอบว่างานปกติยังทำได้
- สแกนเทียบ baseline เป็นรอบ เพื่อหา configuration drift

ปิดเพียง port ที่ firewall ยังไม่เท่ากับปิด service ถ้าไม่ใช้จริงให้ปิดทั้งสอง

## สรุป

- ลด จำกัด อัปเดต เฝ้าดู
- เปลี่ยนทีละเรื่อง ทดสอบ และมีทางย้อนกลับ
