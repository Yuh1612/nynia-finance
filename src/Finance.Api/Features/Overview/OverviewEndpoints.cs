using Finance.Api.Data;
using Finance.Api.Domain;
using Finance.Api.Features.Accounts;
using Finance.Api.Features.Transactions;
using Finance.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Finance.Api.Features.Overview;

public record MonthPoint(string Month, long Income, long Expense);

public record OverviewDto(
    string Month,
    long TotalAssets,
    long ChangeThisMonth, // net balance change from the month's transactions; transfers cancel out
    MonthTotals Totals,
    List<AccountDto> Accounts,
    List<MonthPoint> History,
    List<TxDto> Recent,
    int PendingCount);

public static class OverviewEndpoints
{
    public static void MapOverviewEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/overview", async (string? month, AppDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var (year, mon) = VnTime.ParseMonth(month) ?? VnTime.CurrentMonth(clock);
            var (from, to) = VnTime.MonthRange(year, mon);

            var accounts = await AccountEndpoints.ListAsync(db, ct);
            var totals = await Ledger.MonthTotalsAsync(db, from, to, ct);
            var change = await db.Transactions.Where(Ledger.AffectsBalance)
                .Where(t => t.OccurredAt >= from && t.OccurredAt < to)
                .SumAsync(t => t.Amount, ct);

            var history = new List<MonthPoint>();
            for (var i = 5; i >= 0; i--)
            {
                var d = new DateTime(year, mon, 1).AddMonths(-i);
                var (f, t) = VnTime.MonthRange(d.Year, d.Month);
                var m = i == 0 ? totals : await Ledger.MonthTotalsAsync(db, f, t, ct);
                history.Add(new MonthPoint($"{d:yyyy-MM}", m.Income, m.Expense));
            }

            var recentRows = await db.Transactions.Where(t => t.TransferGroupId == null || t.Amount < 0)
                .OrderByDescending(t => t.OccurredAt).ThenByDescending(t => t.Id)
                .Take(8).ToListAsync(ct);

            return new OverviewDto(
                $"{year:D4}-{mon:D2}",
                accounts.Sum(a => a.Balance),
                change,
                totals,
                accounts.Where(a => !a.Archived || a.Balance != 0).ToList(),
                history,
                await TransactionEndpoints.ToDtosAsync(db, recentRows, ct),
                await db.Transactions.CountAsync(t => t.Status == TxStatus.Pending, ct));
        });
    }
}
