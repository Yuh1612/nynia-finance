# CLAUDE.md: Finance

Bổ sung cho `../CLAUDE.md`. Chỉ ghi những gì riêng của dự án này.

- Repo git riêng (root = `Finance/`), branch `main`, đẩy lên GitHub `nynia-finance` → workflow tự deploy.
- Làm theo **giai đoạn** trong `../docs/finance/FINANCE-PLAN.md`; hết mỗi giai đoạn dừng lại cho chủ dự án duyệt. Mỗi giai đoạn phải cập nhật chương tương ứng trong `../docs/finance/finance-guide.html` (hướng dẫn có hình minh hoạ).
- .NET **10** (LTS), không lên .NET 11. Package ASP.NET ghim `10.*` (bản 11 không chạy trên net10).
- Angular 21 (standalone, signals, zoneless), Tailwind 4 qua `.postcssrc.json`. Màu/font lấy từ `design/ui-mockups.html`, khai báo trong `@theme` ở `web/src/styles.css`. Dùng token (`bg-surface`, `bg-brand`, `text-mute`, `border-edge`, `card`…), không viết hex mới nếu đã có token. **Dark mode**: class `.dark` trên `<html>` (script trong `index.html` + `core/theme.service.ts`, lưu `localStorage.theme`), `.dark { --color-… }` trong `styles.css` đổi giá trị token, nên **không dùng `bg-white`** (dùng `bg-surface`); thẻ nền tối dùng `bg-hero`, không dùng `bg-ink`.
- Cài package frontend bằng **npm 11** (`npx -y npm@11 install ...`); npm 10.9 lỗi `edgesOut`.
- Đăng nhập kiểu BFF: cookie `fin_session` (HttpOnly). Mọi endpoint mặc định cần đăng nhập (fallback policy); endpoint công khai phải `.AllowAnonymous()`. Request ghi (POST/PUT/DELETE) dưới `/api` phải có header `X-XSRF-TOKEN` (Angular HttpClient tự gửi). `/api/hook/*` miễn XSRF, sẽ dùng Bearer token riêng.
- `/api/*` không khớp → 404 (không trả `index.html`). Service worker đã loại `/api/**` và `/signin-google` khỏi navigation.
- Tiền lưu `long` (VND). Giờ lưu UTC, hiển thị Asia/Ho_Chi_Minh.
- Dữ liệu ở `DATA_DIR` (`/data` trong container, `src/Finance.Api/App_Data/` khi chạy local; không dùng `data/` vì trùng thư mục code `Data/` trên Windows).
- Hạn chế comment, chỉ comment chỗ khó hiểu.
- Quy tắc tiền nằm ở `src/Finance.Api/Domain/Ledger.cs`: số dư = OpeningBalance + giao dịch `Confirmed` từ `OpeningAt`; thống kê thu/chi bỏ giao dịch `ExcludeFromStats`, chuyển nội bộ (`TransferGroupId`, 2 dòng, dòng âm là dòng chính) và `Pending`. Tháng cắt theo giờ VN (`Infrastructure/VnTime.cs`, UTC+7 cố định).
- Đổi bảng: `dotnet ef migrations add <Ten> --project src/Finance.Api -o Data/Migrations`. Danh mục mặc định seed qua `HasData`, không đổi Id cũ.
- Test API ghi dữ liệu: dùng `SignedInFactory` + `ClientAsync()` (tự đăng nhập + gửi XSRF), mỗi test một DB mới.
