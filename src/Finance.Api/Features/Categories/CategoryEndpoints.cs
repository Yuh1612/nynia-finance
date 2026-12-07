using Finance.Api.Data;
using Finance.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Finance.Api.Features.Categories;

public record CategoryDto(int Id, string Name, CategoryKind Kind, string? Icon, bool IsDefault, string? Keywords, int SortOrder, int TxCount);

public record CategoryInput(string? Name, CategoryKind? Kind, string? Icon, string? Keywords, int? SortOrder);

public static class CategoryEndpoints
{
    public static void MapCategoryEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/categories");

        g.MapGet("/", async (AppDbContext db, CancellationToken ct) => await ListAsync(db, ct));

        g.MapPost("/", async (CategoryInput input, AppDbContext db, CancellationToken ct) =>
        {
            var errors = await ValidateAsync(input, null, db, ct);
            if (errors.Any) return errors.ToResult();

            var maxOrder = await db.Categories.MaxAsync(c => (int?)c.SortOrder, ct) ?? 0;
            var category = new Category
            {
                Name = input.Name!.Trim(),
                Kind = input.Kind!.Value,
                Icon = Clean(input.Icon),
                Keywords = Clean(input.Keywords),
                SortOrder = input.SortOrder ?? maxOrder + 1,
            };
            db.Categories.Add(category);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/categories/{category.Id}", (await ListAsync(db, ct)).First(c => c.Id == category.Id));
        });

        g.MapPut("/{id:int}", async (int id, CategoryInput input, AppDbContext db, CancellationToken ct) =>
        {
            var category = await db.Categories.FindAsync([id], ct);
            if (category is null) return Results.NotFound();

            var errors = await ValidateAsync(input, category, db, ct);
            if (errors.Any) return errors.ToResult();

            category.Name = input.Name!.Trim();
            category.Kind = input.Kind!.Value;
            category.Icon = Clean(input.Icon);
            category.Keywords = Clean(input.Keywords);
            if (input.SortOrder is { } order) category.SortOrder = order;
            await db.SaveChangesAsync(ct);
            return Results.Ok((await ListAsync(db, ct)).First(c => c.Id == id));
        });

        // Transactions keep existing; their category just becomes empty (FK is ON DELETE SET NULL)
        g.MapDelete("/{id:int}", async (int id, AppDbContext db, CancellationToken ct) =>
        {
            var deleted = await db.Categories.Where(c => c.Id == id).ExecuteDeleteAsync(ct);
            return deleted == 0 ? Results.NotFound() : Results.NoContent();
        });
    }

    private static async Task<List<CategoryDto>> ListAsync(AppDbContext db, CancellationToken ct)
    {
        var counts = await db.Transactions.Where(t => t.CategoryId != null)
            .GroupBy(t => t.CategoryId!.Value)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, ct);

        var categories = await db.Categories.OrderBy(c => c.Kind).ThenBy(c => c.SortOrder).ThenBy(c => c.Id).ToListAsync(ct);
        return categories.Select(c => new CategoryDto(c.Id, c.Name, c.Kind, c.Icon, c.IsDefault, c.Keywords, c.SortOrder, counts.GetValueOrDefault(c.Id))).ToList();
    }

    private static async Task<Errors> ValidateAsync(CategoryInput input, Category? existing, AppDbContext db, CancellationToken ct)
    {
        var errors = new Errors()
            .When(string.IsNullOrWhiteSpace(input.Name), "name", "Nhập tên danh mục.")
            .When(input.Name?.Trim().Length > 60, "name", "Tên tối đa 60 ký tự.")
            .When(input.Kind is null, "kind", "Chọn danh mục chi hay thu.")
            .When(input.Icon?.Trim().Length > 16, "icon", "Biểu tượng quá dài.")
            .When(input.Keywords?.Trim().Length > 500, "keywords", "Từ khoá tối đa 500 ký tự.");
        if (errors.Any) return errors;

        var name = input.Name!.Trim();
        var kind = input.Kind!.Value;
        // Compared in memory: SQLite's lower() ignores Vietnamese letters
        var sameKind = await db.Categories.Where(c => c.Kind == kind && c.Id != (existing == null ? 0 : existing.Id))
            .Select(c => c.Name).ToListAsync(ct);
        return errors.When(sameKind.Any(n => string.Equals(n, name, StringComparison.CurrentCultureIgnoreCase)),
            "name", "Đã có danh mục cùng tên.");
    }

    private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
