using System.Text.Json;
using System.Text.Json.Serialization;
using Finance.Api.Data;
using Finance.Api.Features.Accounts;
using Finance.Api.Features.Auth;
using Finance.Api.Features.Categories;
using Finance.Api.Features.Overview;
using Finance.Api.Features.Transactions;
using Finance.Api.Infrastructure;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var dataDir = builder.Configuration["DATA_DIR"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data");
Directory.CreateDirectory(dataDir);

// Keys must survive container restarts, otherwise every deploy logs the user out
builder.Services.AddDataProtection()
    .SetApplicationName("finance")
    .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(dataDir, "keys")));

builder.Services.AddDbContext<AppDbContext>(o => o.UseSqlite($"Data Source={Path.Combine(dataDir, "finance.db")}"));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));

builder.Services.AddFinanceAuth(builder.Configuration, builder.Environment);
builder.Services.AddAntiforgery(o =>
{
    o.HeaderName = "X-XSRF-TOKEN";
    o.Cookie.Name = "fin_af";
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}

app.UseFinanceStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.UseApiAntiforgery();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
app.MapAuthEndpoints();
app.MapAccountEndpoints();
app.MapCategoryEndpoints();
app.MapTransactionEndpoints();
app.MapOverviewEndpoints();
app.Map("/api/{**rest}", () => Results.NotFound()).AllowAnonymous();
app.MapFallbackToFile("index.html", WebAppExtensions.StaticFiles).AllowAnonymous();

app.Run();

public partial class Program;
