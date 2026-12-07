namespace Finance.Api.Infrastructure;

/// <summary>Vietnam is UTC+7 all year (no DST), so a fixed offset avoids depending on tzdata in the image.</summary>
public static class VnTime
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(7);

    public static DateTime ToVn(DateTime utc) => utc + Offset;

    /// <summary>[start, end) of a calendar month in Vietnam, as UTC instants.</summary>
    public static (DateTime FromUtc, DateTime ToUtc) MonthRange(int year, int month)
    {
        var first = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
        return (first - Offset, first.AddMonths(1) - Offset);
    }

    public static (int Year, int Month) CurrentMonth(TimeProvider clock)
    {
        var now = ToVn(clock.GetUtcNow().UtcDateTime);
        return (now.Year, now.Month);
    }

    /// <summary>Parses "2026-12" into (year, month); null when the text is not a valid month.</summary>
    public static (int Year, int Month)? ParseMonth(string? text)
    {
        if (text is { Length: 7 } && text[4] == '-'
            && int.TryParse(text.AsSpan(0, 4), out var y) && int.TryParse(text.AsSpan(5, 2), out var m)
            && y is >= 2000 and <= 2100 && m is >= 1 and <= 12)
            return (y, m);
        return null;
    }
}
