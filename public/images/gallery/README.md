# Photo Mode Gallery (`public/images/gallery/`)

Thả trực tiếp các file ảnh chụp của bạn vào thư mục này (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`).

- Website tự động quét toàn bộ ảnh trong thư mục này qua `/api/gallery` (không cần sửa code).
- Mỗi lần nhấn vào máy ảnh **Sony α7 IV** hoặc nút **Đổi ảnh ngẫu nhiên**, hệ thống chọn ảnh ngẫu nhiên theo cơ chế **Shuffle-Bag**: **không bao giờ lặp lại ảnh đã hiện** cho đến khi hiển thị hết toàn bộ ảnh trong thư mục, sau đó mới xáo lại vòng mới (và tránh trùng tấm cuối vừa xem).
- Gợi ý đặt tên file thân thiện (ví dụ: `saigon-golden-hour.jpg` → tự hiển thị tiêu đề `"Saigon Golden Hour"`).
