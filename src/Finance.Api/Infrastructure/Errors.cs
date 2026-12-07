namespace Finance.Api.Infrastructure;

/// <summary>Collects field errors (Vietnamese, shown as-is by the UI) and turns them into a 400 ValidationProblem.</summary>
public sealed class Errors
{
    private readonly Dictionary<string, string[]> _items = [];

    public bool Any => _items.Count > 0;

    public Errors Add(string field, string message)
    {
        _items[field] = [.. _items.GetValueOrDefault(field, []), message];
        return this;
    }

    public Errors When(bool condition, string field, string message) => condition ? Add(field, message) : this;

    public IResult ToResult() => Results.ValidationProblem(_items);

    public static IResult Conflict(string code, string message) =>
        Results.Conflict(new { error = code, message });
}
