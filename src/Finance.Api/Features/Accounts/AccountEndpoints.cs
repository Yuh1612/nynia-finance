using Finance.Api.Data;
using Finance.Api.Domain;
using Finance.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Finance.Api.Features.Accounts;

public record AccountDto(
    int Id, string Name, AccountType Type, string Currency,
    long OpeningBalance, DateTime OpeningAt, bool Archived, int SortOrder,
    long Balance, int TxCount, DateTime? LastTxAt);

public record AccountInput(string? Name, AccountType? Type, long? OpeningBalance, DateTimeOffset? OpeningAt, bool? Archived, int? SortOrder);

public static class AccountEndpoints
{
    public const long MaxAmount = 1_000_000_000_000_000; // 10^15 VND: far beyond any real balance, and sums can never overflow long

    public static void MapAccountEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/accounts");

        g.MapGet("/", async (AppDbContext db, CancellationToken ct) => await ListAsync(db, ct));

        g.MapGet("/{id:int}", async (int id, AppDbContext db, CancellationToken ct) =>
            (await ListAsync(db, ct)).FirstOrDefault(a => a.Id == id) is { } dto ? Results.Ok(dto) : Results.NotFound());

        g.MapPost("/", async (AccountInput input, AppDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var errors = Validate(input, isCreate: true);
            if (errors.Any) return errors.ToResult();

            var now = clock.GetUtcNow().UtcDateTime;
            var maxOrder = await db.Accounts.MaxAsync(a => (int?)a.SortOrder, ct) ?? 0;
            var account = new Account
            {
                Name = input.Name!.Trim(),
                Type = input.Type!.Value,
                OpeningBalance = input.OpeningBalance ?? 0,
                OpeningAt = input.OpeningAt?.UtcDateTime ?? now,
                Archived = input.Archived ?? false,
                SortOrder = input.SortOrder ?? maxOrder + 1,
                CreatedAt = now,
            };
            db.Accounts.Add(account);
            await db.SaveChangesAsync(ct);

            var dto = (await ListAsync(db, ct)).First(a => a.Id == account.Id);
            return Results.Created($"/api/accounts/{account.Id}", dto);
        });

        g.MapPut("/{id:int}", async (int id, AccountInput input, AppDbContext db, CancellationToken ct) =>
        {
            var account = await db.Accounts.FindAsync([id], ct);
            if (account is null) return Results.NotFound();

            var errors = Validate(input, isCreate: false);
            if (errors.Any) return errors.ToResult();

            if (input.Name is not null) account.Name = input.Name.Trim();
            if (input.Type is { } type) account.Type = type;
            if (input.OpeningBalance is { } opening) account.OpeningBalance = opening;
            if (input.OpeningAt is { } openingAt) account.OpeningAt = openingAt.UtcDateTime;
            if (input.Archived is { } archived) account.Archived = archived;
            if (input.SortOrder is { } order) account.SortOrder = order;
            await db.SaveChangesAsync(ct);

            return Results.Ok((await ListAsync(db, ct)).First(a => a.Id == id));
        });

        g.MapDelete("/{id:int}", async (int id, AppDbContext db, CancellationToken ct) =>
        {
            var account = await db.Accounts.FindAsync([id], ct);
            if (account is null) return Results.NotFound();
            if (await db.Transactions.AnyAsync(t => t.AccountId == id, ct))
                return Errors.Conflict("has_transactions", "Nguồn tiền đã có giao dịch, không xoá được. Hãy chọn \"Ẩn\" thay vì xoá.");

            db.Accounts.Remove(account);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });
    }

    public static async Task<List<AccountDto>> ListAsync(AppDbContext db, CancellationToken ct)
    {
        var balances = await Ledger.BalancesAsync(db, ct);
        var stats = await db.Transactions
            .GroupBy(t => t.AccountId)
            .Select(g => new { g.Key, Count = g.Count(), Last = g.Max(t => t.OccurredAt) })
            .ToDictionaryAsync(x => x.Key, ct);

        var accounts = await db.Accounts.OrderBy(a => a.SortOrder).ThenBy(a => a.Id).ToListAsync(ct);
        return accounts.Select(a =>
        {
            var s = stats.GetValueOrDefault(a.Id);
            return new AccountDto(a.Id, a.Name, a.Type, a.Currency, a.OpeningBalance, a.OpeningAt, a.Archived, a.SortOrder,
                balances.GetValueOrDefault(a.Id), s?.Count ?? 0, s?.Last);
        }).ToList();
    }

    private static Errors Validate(AccountInput input, bool isCreate) => new Errors()
        .When(isCreate && string.IsNullOrWhiteSpace(input.Name), "name", "Nhập tên nguồn tiền.")
        .When(!isCreate && input.Name is not null && string.IsNullOrWhiteSpace(input.Name), "name", "Tên không được để trống.")
        .When(input.Name?.Trim().Length > 100, "name", "Tên tối đa 100 ký tự.")
        .When(isCreate && input.Type is null, "type", "Chọn loại nguồn tiền.")
        .When(input.Type is { } t && !Enum.IsDefined(t), "type", "Loại nguồn tiền không hợp lệ.")
        .When(input.OpeningBalance is { } b && Math.Abs(b) > MaxAmount, "openingBalance", "Số dư quá lớn.");
}
