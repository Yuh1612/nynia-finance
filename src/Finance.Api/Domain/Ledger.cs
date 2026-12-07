using System.Linq.Expressions;
using Finance.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Finance.Api.Domain;

/// <summary>The money rules, written as expressions so EF runs them in SQLite.</summary>
public static class Ledger
{
    /// <summary>Changes the account balance: confirmed and not before the opening balance was taken.</summary>
    public static readonly Expression<Func<Transaction, bool>> AffectsBalance =
        t => t.Status == TxStatus.Confirmed && t.OccurredAt >= t.Account.OpeningAt;

    /// <summary>Counts in income/expense reports. Transfers never count; excluded ones still move the balance.</summary>
    public static readonly Expression<Func<Transaction, bool>> InStats =
        t => t.Status == TxStatus.Confirmed && !t.ExcludeFromStats && t.TransferGroupId == null;

    public static async Task<Dictionary<int, long>> BalancesAsync(AppDbContext db, CancellationToken ct = default)
    {
        var sums = await db.Transactions
            .Where(AffectsBalance)
            .GroupBy(t => t.AccountId)
            .Select(g => new { g.Key, Sum = g.Sum(t => t.Amount) })
            .ToDictionaryAsync(x => x.Key, x => x.Sum, ct);

        var accounts = await db.Accounts.Select(a => new { a.Id, a.OpeningBalance }).ToListAsync(ct);
        return accounts.ToDictionary(a => a.Id, a => a.OpeningBalance + sums.GetValueOrDefault(a.Id));
    }

    public static async Task<MonthTotals> MonthTotalsAsync(AppDbContext db, DateTime fromUtc, DateTime toUtc, CancellationToken ct = default)
    {
        var inMonth = db.Transactions.Where(t => t.OccurredAt >= fromUtc && t.OccurredAt < toUtc);
        var counted = inMonth.Where(InStats);

        var income = await counted.Where(t => t.Amount > 0).GroupBy(_ => 1)
            .Select(g => new { Sum = g.Sum(t => t.Amount), Count = g.Count() }).FirstOrDefaultAsync(ct);
        var expense = await counted.Where(t => t.Amount < 0).GroupBy(_ => 1)
            .Select(g => new { Sum = g.Sum(t => t.Amount), Count = g.Count() }).FirstOrDefaultAsync(ct);
        var excluded = await inMonth.CountAsync(t => t.Status == TxStatus.Confirmed && t.ExcludeFromStats && t.TransferGroupId == null, ct);

        return new MonthTotals(income?.Sum ?? 0, income?.Count ?? 0, -(expense?.Sum ?? 0), expense?.Count ?? 0, excluded);
    }
}

/// <param name="Expense">Positive number.</param>
public record MonthTotals(long Income, int IncomeCount, long Expense, int ExpenseCount, int ExcludedCount);
