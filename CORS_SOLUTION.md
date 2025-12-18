# แก้ปัญหา CORS เมื่อ Fetch WSDL

## ปัญหา
เมื่อพยายาม fetch WSDL จาก URL: `http://192.168.0.210:9081/...` จะเจอ error:
```
Failed to fetch
Access to fetch at '...' from origin 'http://localhost:3000' has been blocked by CORS policy
```

## สาเหตุ
Browser ป้องกันไม่ให้ JavaScript fetch ข้อมูลจาก origin อื่น (Cross-Origin) เว้นแต่ server จะอนุญาตผ่าน CORS headers

---

## 🔧 วิธีแก้ (เลือก 1 วิธี)

### ✅ วิธีที่ 1: ใช้ Proxy Server (แนะนำ)

#### ขั้นตอน:

1. **เปิด Terminal ใหม่** และรัน proxy server:
```bash
node proxy-server.js
```

จะเห็น:
```
CORS Proxy Server running on http://localhost:3001
Usage: http://localhost:3001?url=YOUR_WSDL_URL
```

2. **ใน Terminal อีกอัน** รัน React app:
```bash
npm start
```

3. **ใช้งานปกติ** - proxy จะจัดการ CORS ให้อัตโนมัติ

#### ปิด Proxy (ถ้า server รองรับ CORS แล้ว):
แก้ไขไฟล์ `src/services/wsdlParser.js`:
```javascript
const USE_PROXY = false; // เปลี่ยนเป็น false
```

---

### ✅ วิธีที่ 2: แก้ที่ Server (แนะนำสำหรับ Production)

ติดต่อทีม IT ให้เพิ่ม CORS headers ที่ Web Server:

#### สำหรับ IIS (Windows):
เพิ่มใน `web.config`:
```xml
<system.webServer>
  <httpProtocol>
    <customHeaders>
      <add name="Access-Control-Allow-Origin" value="*" />
      <add name="Access-Control-Allow-Methods" value="GET, OPTIONS" />
      <add name="Access-Control-Allow-Headers" value="Content-Type" />
    </customHeaders>
  </httpProtocol>
</system.webServer>
```

#### สำหรับ Apache:
เพิ่มใน `.htaccess` หรือ Apache config:
```apache
Header set Access-Control-Allow-Origin "*"
Header set Access-Control-Allow-Methods "GET, OPTIONS"
Header set Access-Control-Allow-Headers "Content-Type"
```

#### สำหรับ Nginx:
```nginx
add_header 'Access-Control-Allow-Origin' '*';
add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS';
add_header 'Access-Control-Allow-Headers' 'Content-Type';
```

---

### ✅ วิธีที่ 3: Chrome Extension (Development Only)

**⚠️ เฉพาะสำหรับ Development เท่านั้น!**

1. ติดตั้ง Extension: [CORS Unblock](https://chrome.google.com/webstore/detail/cors-unblock/)
2. เปิด Extension
3. Refresh หน้าเว็บ

---

## 🎯 วิธีที่แนะนำ

| สถานการณ์ | วิธีที่แนะนำ |
|-----------|--------------|
| Development (ทดสอบเร็วๆ) | วิธีที่ 1: Proxy Server |
| Production (ใช้งานจริง) | วิธีที่ 2: แก้ที่ Server |
| Demo ชั่วคราว | วิธีที่ 3: Chrome Extension |

---

## 📝 Note

- Proxy server ใช้ port **3001** (ต้องไม่ซ้ำกับ port อื่น)
- React app ใช้ port **3000**
- ต้องรัน **ทั้ง 2 ตัว** พร้อมกัน

---

## 🐛 Troubleshooting

### ปัญหา: Proxy server ไม่ทำงาน
```bash
# ตรวจสอบว่า port 3001 ว่างไหม
netstat -ano | findstr :3001

# ถ้าไม่ว่าง ให้ปิด process หรือเปลี่ยน port
```

### ปัญหา: ยัง CORS error อยู่
1. ตรวจสอบว่า proxy server รันอยู่
2. เช็คว่า `USE_PROXY = true` ใน wsdlParser.js
3. Refresh browser (Ctrl+F5)

### ปัญหา: fetch ช้า
- ตรวจสอบ network connection
- ลอง ping ไปที่ 192.168.0.210
- ตรวจสอบ firewall

---

## 🔒 Security Note

- Production ควรใช้ specific origin แทน `*`
- ตัวอย่าง: `Access-Control-Allow-Origin: http://your-domain.com`
- อย่าใช้ Chrome Extension ใน Production!
