using System.Net;
using Finance.Api.Data;
using Finance.Api.Features.Accounts;
using Finance.Api.Features.Categories;
using Finance.Api.Features.Overview;
using Finance.Api.Features.Transactions;

namespace Finance.Api.Tests;

public class LedgerTests : IAsyncLifetime
{
    private readonly SignedInFactory _app = new();
    private HttpClient _c = null!;

    public async Task InitializeAsync() => _c = await _app.ClientAsync();

    public async Task DisposeAsync() => await _app.DisposeAsync();

    private const string Opening = "2026-12-01T00:00:00+07:00";

    private async Task<AccountDto> Account(string name, long opening, AccountType type = AccountType.Bank, string openingAt = Opening) =>
        await (await _c.PostJsonAsync("/api/accounts", new { name, type, openingBalance = opening, openingAt })).ReadAsync<AccountDto>();

    private async Task<TxDto> Tx(TxType type, long amount, int accountId, string at = "2026-12-05T08:05:00+07:00",
        int? toAccountId = null, bool exclude = false, string description = "test", int? categoryId = null) =>
        await (await _c.PostJsonAsync("/api/transactions", new
        {
            type, amount, accountId, toAccountId, categoryId, description, occurredAt = at, excludeFromStats = exclude,
        })).ReadAsync<TxDto>();

    private async Task<Dictionary<int, long>> Balances() =>
        (await (await _c.GetAsync("/api/accounts")).ReadAsync<List<AccountDto>>()).ToDictionary(a => a.Id, a => a.Balance);

    private async Task<OverviewDto> Overview(string month = "2026-12") =>
        await (await _c.GetAsync($"/api/overview?month={month}")).ReadAsync<OverviewDto>();

    [Fact]
    public async Task Balance_is_opening_plus_transactions_since_opening()
    {
        var vp = await Account("VPBank", 1_000_000);
        await Tx(TxType.Expense, 59_000, vp.Id);
        await Tx(TxType.Income, 500_000, vp.Id);
        // Already included in the opening balance the owner typed, so it must not count again
        await Tx(TxType.Expense, 200_000, vp.Id, at: "2026-11-30T10:00:00+07:00");

        Assert.Equal(1_441_000, (await Balances())[vp.Id]);
    }

    [Fact]
    public async Task Transfer_moves_money_but_keeps_total_and_stays_out_of_stats()
    {
        var vp = await Account("VPBank", 10_000_000);
        var bidv = await Account("BIDV", 0);
        var t = await Tx(TxType.Transfer, 5_000_000, vp.Id, toAccountId: bidv.Id);

        Assert.Equal(TxType.Transfer, t.Type);
        Assert.Equal(bidv.Id, t.ToAccountId);
        Assert.True(t.ExcludeFromStats);

        var b = await Balances();
        Assert.Equal(5_000_000, b[vp.Id]);
        Assert.Equal(5_000_000, b[bidv.Id]);

        var o = await Overview();
        Assert.Equal(10_000_000, o.TotalAssets);
        Assert.Equal(0, o.ChangeThisMonth);
        Assert.Equal(0, o.Totals.Income);
        Assert.Equal(0, o.Totals.Expense);

        var list = await (await _c.GetAsync("/api/transactions")).ReadAsync<TxPage>();
        Assert.Single(list.Items);
        var forBidv = await (await _c.GetAsync($"/api/transactions?accountId={bidv.Id}")).ReadAsync<TxPage>();
        Assert.Single(forBidv.Items);
        var excluded = await (await _c.GetAsync("/api/transactions?filter=excluded")).ReadAsync<TxPage>();
        Assert.Single(excluded.Items);
    }

    [Fact]
    public async Task Excluded_transaction_changes_balance_but_not_stats()
    {
        var vp = await Account("VPBank", 3_000_000);
        await Tx(TxType.Expense, 2_000_000, vp.Id, exclude: true, description: "Cho bạn mượn");
        await Tx(TxType.Expense, 100_000, vp.Id);

        Assert.Equal(900_000, (await Balances())[vp.Id]);
        var o = await Overview();
        Assert.Equal(100_000, o.Totals.Expense);
        Assert.Equal(1, o.Totals.ExpenseCount);
        Assert.Equal(1, o.Totals.ExcludedCount);
    }

    [Fact]
    public async Task Months_are_cut_at_midnight_vietnam_time()
    {
        var vp = await Account("VPBank", 0, openingAt: "2026-11-01T00:00:00+07:00");
        await Tx(TxType.Expense, 1_000, vp.Id, at: "2026-11-30T23:30:00+07:00");
        await Tx(TxType.Expense, 2_000, vp.Id, at: "2026-12-01T00:10:00+07:00");

        Assert.Equal(1_000, (await Overview("2026-11")).Totals.Expense);
        var dec = await Overview("2026-12");
        Assert.Equal(2_000, dec.Totals.Expense);
        Assert.Equal(6, dec.History.Count);
        Assert.Equal(new MonthPoint("2026-11", 0, 1_000), dec.History[4]);
    }

    [Fact]
    public async Task Changing_a_transfer_into_an_expense_drops_the_second_leg()
    {
        var vp = await Account("VPBank", 1_000_000);
        var bidv = await Account("BIDV", 0);
        var t = await Tx(TxType.Transfer, 300_000, vp.Id, toAccountId: bidv.Id);

        var edited = await (await _c.PutJsonAsync($"/api/transactions/{t.Id}", new
        {
            type = TxType.Expense, amount = 300_000, accountId = vp.Id, categoryId = 1,
            description = "Thật ra là ăn uống", occurredAt = "2026-12-05T08:05:00+07:00",
        })).ReadAsync<TxDto>();

        Assert.Equal(TxType.Expense, edited.Type);
        Assert.Null(edited.ToAccountId);
        Assert.False(edited.ExcludeFromStats);
        var b = await Balances();
        Assert.Equal(700_000, b[vp.Id]);
        Assert.Equal(0, b[bidv.Id]);
        Assert.Equal(300_000, (await Overview()).Totals.Expense);
    }

    [Fact]
    public async Task Changing_an_expense_into_a_transfer_and_deleting_it()
    {
        var vp = await Account("VPBank", 1_000_000);
        var ssi = await Account("SSI", 0, AccountType.Brokerage);
        var t = await Tx(TxType.Expense, 400_000, vp.Id);

        var edited = await (await _c.PutJsonAsync($"/api/transactions/{t.Id}", new
        {
            type = TxType.Transfer, amount = 400_000, accountId = vp.Id, toAccountId = ssi.Id,
            description = "Nạp tiền SSI", occurredAt = "2026-12-05T08:05:00+07:00",
        })).ReadAsync<TxDto>();
        Assert.Equal(TxType.Transfer, edited.Type);
        Assert.Equal(400_000, (await Balances())[ssi.Id]);

        Assert.Equal(HttpStatusCode.NoContent, (await _c.DeleteAsync($"/api/transactions/{t.Id}")).StatusCode);
        var b = await Balances();
        Assert.Equal(1_000_000, b[vp.Id]);
        Assert.Equal(0, b[ssi.Id]);
    }

    [Fact]
    public async Task Account_with_transactions_cannot_be_deleted()
    {
        var vp = await Account("VPBank", 0);
        var empty = await Account("Tạm", 0);
        await Tx(TxType.Income, 1_000, vp.Id);

        Assert.Equal(HttpStatusCode.Conflict, (await _c.DeleteAsync($"/api/accounts/{vp.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await _c.DeleteAsync($"/api/accounts/{empty.Id}")).StatusCode);
    }

    [Fact]
    public async Task Invalid_input_is_rejected()
    {
        var vp = await Account("VPBank", 0);

        var zero = await _c.PostJsonAsync("/api/transactions", new { type = TxType.Expense, amount = 0, accountId = vp.Id, occurredAt = Opening });
        Assert.Equal(HttpStatusCode.BadRequest, zero.StatusCode);
        Assert.Contains("amount", await zero.Content.ReadAsStringAsync());

        var self = await _c.PostJsonAsync("/api/transactions", new { type = TxType.Transfer, amount = 5, accountId = vp.Id, toAccountId = vp.Id, occurredAt = Opening });
        Assert.Equal(HttpStatusCode.BadRequest, self.StatusCode);

        var noName = await _c.PostJsonAsync("/api/accounts", new { name = " ", type = AccountType.Cash });
        Assert.Equal(HttpStatusCode.BadRequest, noName.StatusCode);
    }

    [Fact]
    public async Task Writes_without_xsrf_header_are_refused()
    {
        var raw = _app.CreateClient();
        var res = await raw.PostJsonAsync("/api/accounts", new { name = "X", type = AccountType.Cash });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        Assert.Contains("invalid_xsrf_token", await res.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Default_categories_are_seeded_and_deleting_one_keeps_its_transactions()
    {
        var cats = await (await _c.GetAsync("/api/categories")).ReadAsync<List<CategoryDto>>();
        Assert.Equal(12, cats.Count);
        Assert.Contains(cats, c => c.Name == "Ăn uống" && c.Kind == CategoryKind.Expense);

        var custom = await (await _c.PostJsonAsync("/api/categories", new { name = "Thú cưng", kind = CategoryKind.Expense, icon = "🐶" })).ReadAsync<CategoryDto>();
        var dup = await _c.PostJsonAsync("/api/categories", new { name = "thú cưng", kind = CategoryKind.Expense });
        Assert.Equal(HttpStatusCode.BadRequest, dup.StatusCode);

        var vp = await Account("VPBank", 0);
        var t = await Tx(TxType.Expense, 50_000, vp.Id, categoryId: custom.Id);
        Assert.Equal("Thú cưng", t.CategoryName);

        Assert.Equal(HttpStatusCode.NoContent, (await _c.DeleteAsync($"/api/categories/{custom.Id}")).StatusCode);
        var after = await (await _c.GetAsync($"/api/transactions/{t.Id}")).ReadAsync<TxDto>();
        Assert.Null(after.CategoryId);
    }

    [Fact]
    public async Task Search_matches_text_and_amount()
    {
        var vp = await Account("VPBank", 0);
        await Tx(TxType.Expense, 59_000, vp.Id, description: "Highlands Coffee");
        await Tx(TxType.Expense, 62_000, vp.Id, description: "Grab đi làm");

        Assert.Single((await (await _c.GetAsync("/api/transactions?q=highlands")).ReadAsync<TxPage>()).Items);
        var byAmount = await (await _c.GetAsync("/api/transactions?q=" + Uri.EscapeDataString("62.000"))).ReadAsync<TxPage>();
        Assert.Equal("Grab đi làm", Assert.Single(byAmount.Items).Description);
    }

    [Fact]
    public async Task Paging_reports_has_more()
    {
        var vp = await Account("VPBank", 0);
        for (var i = 0; i < 3; i++) await Tx(TxType.Expense, 1_000 + i, vp.Id);

        var first = await (await _c.GetAsync("/api/transactions?limit=2")).ReadAsync<TxPage>();
        Assert.Equal(2, first.Items.Count);
        Assert.True(first.HasMore);
        var second = await (await _c.GetAsync("/api/transactions?limit=2&offset=2")).ReadAsync<TxPage>();
        Assert.Single(second.Items);
        Assert.False(second.HasMore);
    }
}
