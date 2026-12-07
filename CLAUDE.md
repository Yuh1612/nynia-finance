# CLAUDE.md: Finance

Bổ sung cho `../CLAUDE.md`. Chỉ ghi những gì riêng của dự án này.

- Repo git riêng (root = `Finance/`), branch `main`, đẩy lên GitHub `nynia-finance` → workflow tự deploy.
- Làm theo **giai đoạn** trong `../docs/finance/FINANCE-PLAN.md`; hết mỗi giai đoạn dừng lại cho chủ dự án duyệt. Mỗi giai đoạn phải cập nhật chương tương ứng trong `../docs/finance/finance-guide.html` (hướng dẫn có hình minh hoạ).
- .NET **10** (LTS), không lên .NET 11. Package ASP.NET ghim `10.*` (bản 11 không chạy trên net10).
- Angular 21 (standalone, signals, zoneless), Tailwind 4 qua `.postcssrc.json`. Màu/font lấy từ `design/ui-mockups.html`, khai báo trong `@theme` ở `web/src/styles.css`. Dùng token (`bg-brand`, `text-mute`, `card`…), không viết hex mới nếu đã có token.
- Cài package frontend bằng **npm 11** (`npx -y npm@11 install ...`); npm 10.9 lỗi `edgesOut`.
- Đăng nhập kiểu BFF: cookie `fin_session` (HttpOnly). Mọi endpoint mặc định cần đăng nhập (fallback policy); endpoint công khai phải `.AllowAnonymous()`. Request ghi (POST/PUT/DELETE) dưới `/api` phải có header `X-XSRF-TOKEN` (Angular HttpClient tự gửi). `/api/hook/*` miễn XSRF, sẽ dùng Bearer token riêng.
- `/api/*` không khớp → 404 (không trả `index.html`). Service worker đã loại `/api/**` và `/signin-google` khỏi navigation.
- Tiền lưu `long` (VND). Giờ lưu UTC, hiển thị Asia/Ho_Chi_Minh.
- Dữ liệu ở `DATA_DIR` (`/data` trong container, `src/Finance.Api/data/` khi chạy local).
- Hạn chế comment, chỉ comment chỗ khó hiểu.
