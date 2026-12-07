# Sổ Tiền — finance.nynia.art

App quản lý tài chính cá nhân (một người dùng). ASP.NET Core 10 + SQLite cho API, Angular 21 + Tailwind 4 cho giao diện (PWA cài lên iPhone).

- Spec: `../docs/finance/FINANCE-SPEC.md` · Plan: `../docs/finance/FINANCE-PLAN.md`
- Hướng dẫn từng bước (có hình minh hoạ): `../docs/finance/finance-guide.html`
- UI mẫu: `design/ui-mockups.html`

## Chạy local

Lần đầu:

```bash
cd web && npx -y npm@11 install && cd ..
dotnet user-secrets --project src/Finance.Api set GOOGLE_CLIENT_ID "xxx.apps.googleusercontent.com"
dotnet user-secrets --project src/Finance.Api set GOOGLE_CLIENT_SECRET "GOCSPX-..."
dotnet user-secrets --project src/Finance.Api set ALLOWED_EMAIL "ban@gmail.com"
```

Mỗi lần dev (2 terminal):

```bash
dotnet watch --project src/Finance.Api      # API ở http://localhost:5080
cd web && npm start                         # mở http://localhost:4200 (proxy /api sang 5080)
```

Test: `dotnet test Finance.slnx` · Build giao diện: `cd web && npx ng build`.

DB local nằm ở `src/Finance.Api/App_Data/finance.db` (xoá file này để làm lại từ đầu). Đổi bảng thì tạo migration (app tự chạy migration khi khởi động):

```bash
dotnet ef migrations add <TenMigration> --project src/Finance.Api -o Data/Migrations
```

> Dùng npm 11 (`npx -y npm@11 ...`): npm 10.9 bị lỗi `edgesOut` khi cài Angular 21.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/Finance.Api/` | API: `Features/<tính năng>/` (endpoint), `Data/` (EF Core, bảng, migration, danh mục mặc định), `Domain/Ledger.cs` (quy tắc số dư/thống kê), `Infrastructure/` |
| `tests/Finance.Api.Tests/` | xUnit + `WebApplicationFactory` |
| `web/` | Angular: `core/` (auth, API, định dạng tiền/giờ VN), `layout/` (sidebar + tab bar), `ui/` (component dùng chung), `pages/` |
| `Dockerfile` | build Angular → publish .NET → 1 image, cổng 8080 |
| `compose.yml` | chạy trên VPS ở `/srv/finance`, volume `finance_data` → `/data` |
| `.github/workflows/deploy.yml` | test → build image lên GHCR → SSH deploy → kiểm tra `/api/health` → dọn image cũ |

## Trên VPS

| File / thứ | Ở đâu |
|---|---|
| `compose.yml`, `.env` | `/srv/finance/` (workflow tự chép, **không sửa `.env` bằng tay**) |
| Dữ liệu (DB, khoá đăng nhập) | docker volume `finance_data` |
| Caddy | block `finance.nynia.art` trong `/srv/caddy/Caddyfile` → `finance-app:8080` |
| Log | `docker logs -f finance-app` |
