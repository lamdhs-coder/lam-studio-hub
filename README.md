# Lam Studio Hub — Cổng quản lý Game & Ứng dụng Vibe Code siêu nhẹ

## Vì sao có thể gắn 50–100+ game mà web KHÔNG BAO GIỜ nặng hay lag?

1. **Tách biệt kiến trúc Micro-App (Zero-Bloat)**:
   - Trang chủ Hub chỉ nặng **~15 KB** (thuần HTML + CSS + Vanilla JS, không React/Next/bundler nặng).
   - Các **game nặng (> 5 MB)** như *Lingo Valley* (46 MB WASM/PCK) nằm ở repo/link tĩnh riêng (`https://lamdhs-coder.github.io/lingo-valley-play/` hoặc subdomain riêng `lingovalley.tenstudio.com`). Hub chỉ lưu **1 dòng JSON + 1 ảnh bìa WebP (< 40 KB)** → thêm 100 game trang chủ vẫn mở trong **< 0.2 giây**!
   - Các **công cụ/ứng dụng nhỏ (≤ 5 MB)** có thể chép thẳng vào `apps/<ten-app>/` — trình duyệt chỉ tải code của app đó **khi người dùng bấm mở**, không tải trên trang chủ.
2. **Tối ưu mượt trên Mobile & PC**:
   - Ảnh bìa dùng định dạng **WebP** siêu nhẹ + `loading="lazy" decoding="async"`.
   - `content-visibility: auto` + hiển thị theo lô 24 thẻ (`Xem thêm`) giúp cuộn 60 FPS kể cả khi danh sách lên tới hàng trăm dự án.
   - Mở trực tiếp toàn màn hình (không nhúng `<iframe>` nặng tốn gấp đôi RAM/GPU cho WebGL/WASM).

---

## Cách thêm 1 game hoặc ứng dụng mới (10 giây)

### 1. Thêm game nặng (Godot, Unity, 3D Web...) đã có link riêng:
```powershell
.\scripts\add-app.ps1 -Id "my-game-2" -Title "Tên Game 2" -Category "game" -Tagline "Mô tả ngắn" -Url "https://lamdhs-coder.github.io/my-game-2/" -ThumbSource "C:\path\to\cover.png" -Tags "Game,Web"
```

### 2. Thêm web app / tool nhẹ (≤ 5 MB) từ thư mục trên máy:
```powershell
.\scripts\add-app.ps1 -Id "pomodoro" -Title "Đồng hồ tập trung" -Category "tool" -Tagline "Học tập trung 25 phút" -LocalFolder "C:\Users\Admin\Documents\pomodoro-app"
```
*(Script tự chặn nếu thư mục > 5 MB để bảo vệ Hub không bao giờ bị phình to!)*

### 3. Xem thử trên máy:
```powershell
.\scripts\dev.ps1
```
Mở trình duyệt tại `http://127.0.0.1:4173`.

### 4. Đẩy lên mạng (tự động kiểm tra & cập nhật GitHub Pages):
```powershell
.\scripts\publish.ps1
```

### 5. Gắn tên miền `.com` sau này (1 lệnh):
```powershell
.\scripts\publish.ps1 -CustomDomain "tenstudio.com"
```
