# 🚀 Hướng dẫn đưa Portfolio lên Cloudflare Pages (Miễn phí 100%)

Thư mục `cloudflare-pages/` chứa phiên bản tối ưu hoàn toàn cho **Cloudflare Pages**, bao gồm:
- Giao diện tĩnh siêu nhanh (`public/index.html`) + **SoundCloud Mini Player**.
- Trang **Admin** (`public/admin/index.html`) quản lý Profile, Nhạc SoundCloud, Projects, Skills, Timeline và Inbox.
- **Cloudflare Pages Functions** (`functions/api/...`) + **Cloudflare D1 Database** (SQLite miễn phí).

---

## Cách 1: Deploy trực tiếp qua GitHub (Khuyên dùng)

### Bước 1: Đẩy code lên GitHub
```powershell
git add .
git commit -m "Add Cloudflare Pages version with Admin & SoundCloud"
git push
```

### Bước 2: Tạo Project trên Cloudflare Pages
1. Đăng nhập **[Cloudflare Dashboard](https://dash.cloudflare.com/)** → chọn **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Chọn repository GitHub của bạn.
3. Cấu hình phần **Build settings**:
   - **Framework preset:** `None`
   - **Build command:** *(để trống)*
   - **Build output directory:** `cloudflare-pages/public`
   - **Root directory:** `cloudflare-pages` *(nếu đặt Root directory là `cloudflare-pages`, thì Build output directory chỉ cần ghi `public`)*
4. Bấm **Save and Deploy** → Sau ~30 giây web sẽ chạy tại `https://<ten-project>.pages.dev`!

---

## Bước 3: Bật lưu dữ liệu cho Admin (Gắn Cloudflare D1 — Miễn phí)

Nếu chưa gắn D1, trang chủ vẫn chạy bình thường bằng dữ liệu mẫu trong `public/data/default.json`. Để Admin lưu được thay đổi thật trên web:

1. Ở Cloudflare Dashboard → **Storage & Databases** → **D1 SQL Database** → **Create** (đặt tên ví dụ `portfolio-db`).
2. Vào project Pages của bạn → **Settings** → **Bindings** → **Add**:
   - **Variable name:** `DB` *(bắt buộc đúng tên `DB`)*
   - **D1 database:** chọn `portfolio-db`.
3. Vào **Settings** → **Environment variables** → thêm các biến:
   - `ADMIN_PASSWORD` = mật khẩu admin bạn muốn (mặc định là `Admin@123`).
   - `SESSION_SECRET` = một chuỗi ngẫu nhiên dài bất kỳ (để ký cookie đăng nhập).
4. Vào tab **Deployments** → bấm **Retry deployment** để áp dụng cấu hình.
5. Truy cập `https://<ten-project>.pages.dev/admin/` → đăng nhập với `admin` và mật khẩu bạn đã đặt (lần đầu mở API, hệ thống sẽ **tự động tạo bảng & seed dữ liệu** vào D1 luôn!).

---

## Cách 2: Deploy nhanh bằng dòng lệnh (không cần GitHub)
```powershell
cd "n:\Portfolio nguyendinhnhathuy\cloudflare-pages"
npx wrangler pages deploy public
```
