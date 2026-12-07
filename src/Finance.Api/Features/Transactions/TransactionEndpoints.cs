using Finance.Api.Data;
using Finance.Api.Features.Accounts;
using Finance.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Finance.Api.Features.Transactions;

public enum TxType { Expense, Income, Transfer }

public enum TxFilter { All, Expense, Income, Excluded, Pending }

/// <summary>A transfer is shown as one item (from → to) although it is stored as two rows.</summary>
public record TxDto(
    long Id, TxType Type, long Amount,
    int AccountId, string AccountName, AccountType AccountType,
    int? ToAccountId, string? ToAccountName,
    int? CategoryId, string? CategoryName, string? CategoryIcon,
    string Description, DateTime OccurredAt, bool ExcludeFromStats,
    TxSource Source, TxStatus Status, string? Note);

public record TxPage(List<TxDto> Items, bool HasMore);

public record TxInput(
    TxType? Type, long? Amount, int? AccountId, int? ToAccountId, int? CategoryId,
    string? Description, DateTimeOffset? OccurredAt, string? Note, bool? ExcludeFromStats);

public static class TransactionEndpoints
{
    public static void MapTransactionEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/transactions");

        g.MapGet("/", async (AppDbContext db, CancellationToken ct,
            int? accountId, string? filter, string? q, int? offset, int? limit) =>
        {
            var take = Math.Clamp(limit ?? 50, 1, 200);
            var kind = Enum.TryParse<TxFilter>(filter, ignoreCase: true, out var f) ? f : TxFilter.All;
            var query = Filter(db, accountId, kind, q);
            var rows = await query
                .OrderByDescending(t => t.OccurredAt).ThenByDescending(t => t.Id)
                .Skip(Math.Max(0, offset ?? 0)).Take(take + 1)
                .ToListAsync(ct);

            var hasMore = rows.Count > take;
            return new TxPage(await ToDtosAsync(db, rows.Take(take).ToList(), ct), hasMore);
        });

        g.MapGet("/{id:long}", async (long id, AppDbContext db, CancellationToken ct) =>
        {
            var legs = await LoadGroupAsync(db, id, ct);
            return legs is null ? Results.NotFound() : Results.Ok((await ToDtosAsync(db, [Primary(legs)], ct))[0]);
        });

        g.MapPost("/", async (TxInput input, AppDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var errors = await ValidateAsync(input, db, ct);
            if (errors.Any) return errors.ToResult();

            var now = clock.GetUtcNow().UtcDateTime;
            var main = new Transaction { Source = TxSource.Manual, CreatedAt = now };
            db.Transactions.Add(main);
            var legs = new List<Transaction> { main };
            Apply(input, legs, db, now);
            await db.SaveChangesAsync(ct);

            var dto = (await ToDtosAsync(db, [Primary(legs)], ct))[0];
            return Results.Created($"/api/transactions/{dto.Id}", dto);
        });

        g.MapPut("/{id:long}", async (long id, TxInput input, AppDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var legs = await LoadGroupAsync(db, id, ct);
            if (legs is null) return Results.NotFound();

            var errors = await ValidateAsync(input, db, ct);
            if (errors.Any) return errors.ToResult();

            Apply(input, legs, db, clock.GetUtcNow().UtcDateTime);
            await db.SaveChangesAsync(ct);
            return Results.Ok((await ToDtosAsync(db, [Primary(legs)], ct))[0]);
        });

        g.MapDelete("/{id:long}", async (long id, AppDbContext db, CancellationToken ct) =>
        {
            var legs = await LoadGroupAsync(db, id, ct);
            if (legs is null) return Results.NotFound();
            db.Transactions.RemoveRange(legs);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });
    }

    private static IQueryable<Transaction> Filter(AppDbContext db, int? accountId, TxFilter filter, string? q)
    {
        // One row per transfer: its outgoing leg
        var query = db.Transactions.Where(t => t.TransferGroupId == null || t.Amount < 0);

        if (accountId is { } acc)
            query = query.Where(t => t.AccountId == acc
                || (t.TransferGroupId != null && db.Transactions.Any(o => o.TransferGroupId == t.TransferGroupId && o.AccountId == acc)));

        query = filter switch
        {
            TxFilter.Expense => query.Where(t => t.TransferGroupId == null && !t.ExcludeFromStats && t.Status == TxStatus.Confirmed && t.Amount < 0),
            TxFilter.Income => query.Where(t => t.TransferGroupId == null && !t.ExcludeFromStats && t.Status == TxStatus.Confirmed && t.Amount > 0),
            TxFilter.Excluded => query.Where(t => t.TransferGroupId != null || t.ExcludeFromStats),
            TxFilter.Pending => query.Where(t => t.Status == TxStatus.Pending),
            _ => query,
        };

        if (!string.IsNullOrWhiteSpace(q))
        {
            var text = q.Trim();
            var pattern = "%" + text.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
            var digits = new string(text.Where(char.IsAsciiDigit).ToArray());
            long? amount = digits.Length is > 0 and <= 15 && text.All(c => char.IsAsciiDigit(c) || c is '.' or ',' or ' ' or '-' or '+')
                ? long.Parse(digits) : null;

            query = query.Where(t =>
                EF.Functions.Like(t.Description, pattern, "\\")
                || (t.Note != null && EF.Functions.Like(t.Note, pattern, "\\"))
                || (t.Category != null && EF.Functions.Like(t.Category.Name, pattern, "\\"))
                || (amount != null && (t.Amount == amount || t.Amount == -amount)));
        }

        return query;
    }

    /// <summary>The transaction plus its transfer partner, if any. Null when the id does not exist.</summary>
    private static async Task<List<Transaction>?> LoadGroupAsync(AppDbContext db, long id, CancellationToken ct)
    {
        var tx = await db.Transactions.FindAsync([id], ct);
        if (tx is null) return null;
        if (tx.TransferGroupId is not { } group) return [tx];
        return await db.Transactions.Where(t => t.TransferGroupId == group).OrderBy(t => t.Amount).ToListAsync(ct);
    }

    private static Transaction Primary(List<Transaction> legs) =>
        legs.Count == 1 ? legs[0] : legs.First(t => t.Amount < 0);

    /// <summary>Writes the input onto the stored rows, adding or removing the second transfer leg as the type requires.</summary>
    private static void Apply(TxInput input, List<Transaction> legs, AppDbContext db, DateTime now)
    {
        var amount = input.Amount!.Value;
        var main = Primary(legs);

        main.AccountId = input.AccountId!.Value;
        main.Description = input.Description?.Trim() ?? "";
        main.OccurredAt = input.OccurredAt!.Value.UtcDateTime;
        main.Note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim();
        main.Status = TxStatus.Confirmed; // saving a pending item from the review list confirms it
        main.UpdatedAt = now;

        if (input.Type == TxType.Transfer)
        {
            var incoming = legs.FirstOrDefault(t => t != main);
            if (incoming is null)
            {
                incoming = new Transaction { Source = main.Source, CreatedAt = now };
                db.Transactions.Add(incoming);
                legs.Add(incoming);
            }

            var group = main.TransferGroupId ?? Guid.NewGuid();
            foreach (var leg in legs)
            {
                leg.TransferGroupId = group;
                leg.ExcludeFromStats = true;
                leg.CategoryId = null;
            }
            main.Amount = -amount;
            incoming.Amount = amount;
            incoming.AccountId = input.ToAccountId!.Value;
            incoming.Description = main.Description;
            incoming.OccurredAt = main.OccurredAt;
            incoming.Note = main.Note;
            incoming.Status = TxStatus.Confirmed;
            incoming.UpdatedAt = now;
        }
        else
        {
            foreach (var extra in legs.Where(t => t != main).ToList())
            {
                db.Transactions.Remove(extra);
                legs.Remove(extra);
            }
            main.TransferGroupId = null;
            main.Amount = input.Type == TxType.Expense ? -amount : amount;
            main.CategoryId = input.CategoryId;
            main.ExcludeFromStats = input.ExcludeFromStats ?? false;
        }
    }

    private static async Task<Errors> ValidateAsync(TxInput input, AppDbContext db, CancellationToken ct)
    {
        var errors = new Errors()
            .When(input.Type is null, "type", "Chọn Chi, Thu hoặc Chuyển.")
            .When(input.Amount is null or <= 0, "amount", "Nhập số tiền lớn hơn 0.")
            .When(input.Amount > AccountEndpoints.MaxAmount, "amount", "Số tiền quá lớn.")
            .When(input.AccountId is null, "accountId", "Chọn nguồn tiền.")
            .When(input.OccurredAt is null, "occurredAt", "Chọn thời gian.")
            .When(input.Description?.Trim().Length > 200, "description", "Nội dung tối đa 200 ký tự.")
            .When(input.Note?.Trim().Length > 1000, "note", "Ghi chú tối đa 1000 ký tự.");

        if (input.Type == TxType.Transfer)
        {
            errors.When(input.ToAccountId is null, "toAccountId", "Chọn nguồn tiền nhận.")
                  .When(input.ToAccountId is not null && input.ToAccountId == input.AccountId, "toAccountId", "Nguồn đi và nguồn đến phải khác nhau.");
        }
        if (errors.Any) return errors;

        var ids = new[] { input.AccountId!.Value, input.ToAccountId ?? input.AccountId.Value };
        var found = await db.Accounts.Where(a => ids.Contains(a.Id)).Select(a => a.Id).ToListAsync(ct);
        errors.When(!found.Contains(ids[0]), "accountId", "Nguồn tiền không tồn tại.");
        if (input.Type == TxType.Transfer) errors.When(!found.Contains(ids[1]), "toAccountId", "Nguồn tiền nhận không tồn tại.");
        if (input.Type != TxType.Transfer && input.CategoryId is { } cat)
            errors.When(!await db.Categories.AnyAsync(c => c.Id == cat, ct), "categoryId", "Danh mục không tồn tại.");
        return errors;
    }

    public static async Task<List<TxDto>> ToDtosAsync(AppDbContext db, List<Transaction> rows, CancellationToken ct)
    {
        var groups = rows.Where(t => t.TransferGroupId != null).Select(t => t.TransferGroupId!.Value).ToList();
        var incoming = groups.Count == 0 ? [] : await db.Transactions
            .Where(t => t.TransferGroupId != null && groups.Contains(t.TransferGroupId.Value) && t.Amount > 0)
            .ToDictionaryAsync(t => t.TransferGroupId!.Value, ct);

        var accounts = await db.Accounts.ToDictionaryAsync(a => a.Id, ct);
        var categories = await db.Categories.ToDictionaryAsync(c => c.Id, ct);

        return rows.Select(t =>
        {
            var acc = accounts[t.AccountId];
            var to = t.TransferGroupId is { } gid && incoming.TryGetValue(gid, out var inLeg) ? accounts[inLeg.AccountId] : null;
            var cat = t.CategoryId is { } cid ? categories.GetValueOrDefault(cid) : null;
            var type = t.TransferGroupId != null ? TxType.Transfer : t.Amount < 0 ? TxType.Expense : TxType.Income;
            return new TxDto(t.Id, type, Math.Abs(t.Amount),
                acc.Id, acc.Name, acc.Type, to?.Id, to?.Name,
                cat?.Id, cat?.Name, cat?.Icon,
                t.Description, t.OccurredAt, t.ExcludeFromStats, t.Source, t.Status, t.Note);
        }).ToList();
    }
}
