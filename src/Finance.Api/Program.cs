using Finance.Api.Features.Auth;
using Finance.Api.Infrastructure;
using Microsoft.AspNetCore.DataProtection;

var builder = WebApplication.CreateBuilder(args);

var dataDir = builder.Configuration["DATA_DIR"] ?? Path.Combine(builder.Environment.ContentRootPath, "data");
Directory.CreateDirectory(dataDir);

// Keys must survive container restarts, otherwise every deploy logs the user out
builder.Services.AddDataProtection()
    .SetApplicationName("finance")
    .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(dataDir, "keys")));

builder.Services.AddFinanceAuth(builder.Configuration, builder.Environment);
builder.Services.AddAntiforgery(o =>
{
    o.HeaderName = "X-XSRF-TOKEN";
    o.Cookie.Name = "fin_af";
});

var app = builder.Build();

app.UseFinanceStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.UseApiAntiforgery();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
app.MapAuthEndpoints();
app.Map("/api/{**rest}", () => Results.NotFound()).AllowAnonymous();
app.MapFallbackToFile("index.html", WebAppExtensions.StaticFiles).AllowAnonymous();

app.Run();

public partial class Program;
