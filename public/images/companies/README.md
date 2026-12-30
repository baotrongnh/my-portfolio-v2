# Company Logos

Đặt file ảnh logo công ty vào thư mục này (ví dụ: `fpt-software.png`, `mindx.png`, `vng.svg`, ...).

Sau đó cập nhật trường `"logo"` trong `src/data/experience.json`:

```json
{
  "id": "fpt-software",
  "company": "FPT Software",
  "logo": "/images/companies/fpt-software.png",
  "logoBg": "light"
}
```

- Hỗ trợ `.png`, `.svg`, `.webp`, `.jpg`.
- `logoBg`:
  - `"light"` (mặc định): nền sáng dịu, phù hợp với đa số logo chữ tối/nhiều màu.
  - `"dark"`: nền tối, phù hợp nếu logo có chữ trắng.
  - `"glass"`: nền kính trong suốt.
- Nếu để `"logo": ""` hoặc chưa có ảnh, giao diện sẽ tự động hiển thị badge chữ viết tắt của công ty (ví dụ: `FS`, `MX`).
