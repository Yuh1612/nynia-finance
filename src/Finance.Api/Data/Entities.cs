namespace Finance.Api.Data;

public enum AccountType { Bank, Ewallet, Fund, Brokerage, Cash }

public enum CategoryKind { Expense, Income }

public enum TxSource { Manual, Webhook }

public enum TxStatus { Confirmed, Pending }

public class Account
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public AccountType Type { get; set; }
    public string Currency { get; set; } = "VND";
    /// <summary>Balance the owner typed in when they started tracking this account.</summary>
    public long OpeningBalance { get; set; }
    /// <summary>Only transactions at or after this moment change the balance.</summary>
    public DateTime OpeningAt { get; set; }
    public bool Archived { get; set; }
    public int SortOrder { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class Category
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public CategoryKind Kind { get; set; }
    public string? Icon { get; set; }
    public bool IsDefault { get; set; }
    /// <summary>Comma-separated words used to suggest this category from a notification (phase 2).</summary>
    public string? Keywords { get; set; }
    public int SortOrder { get; set; }
}

public class Transaction
{
    public long Id { get; set; }
    public int AccountId { get; set; }
    public Account Account { get; set; } = null!;
    /// <summary>Signed VND: negative = money out of the account.</summary>
    public long Amount { get; set; }
    public DateTime OccurredAt { get; set; }
    public string Description { get; set; } = "";
    public int? CategoryId { get; set; }
    public Category? Category { get; set; }
    public bool ExcludeFromStats { get; set; }
    /// <summary>Both legs of an internal transfer share this id.</summary>
    public Guid? TransferGroupId { get; set; }
    public TxSource Source { get; set; }
    public TxStatus Status { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
