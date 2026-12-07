using Microsoft.AspNetCore.Antiforgery;
using Microsoft.Net.Http.Headers;

namespace Finance.Api.Infrastructure;

public static class WebAppExtensions
{
    // Shared by UseStaticFiles and the SPA fallback, so index.html is never cached stale after a deploy
    public static readonly StaticFileOptions StaticFiles = new()
    {
        OnPrepareResponse = ctx =>
        {
            var name = ctx.File.Name;
            // Angular adds a content hash to bundle names, so only these must be re-checked every time
            var mustRevalidate = name is "index.html" or "ngsw.json" or "ngsw-worker.js" or "manifest.webmanifest" or "safety-worker.js";
            ctx.Context.Response.Headers[HeaderNames.CacheControl] =
                mustRevalidate ? "no-cache" : "public, max-age=604800";
        }
    };

    public static WebApplication UseFinanceStaticFiles(this WebApplication app)
    {
        app.UseStaticFiles(StaticFiles);
        return app;
    }

    // Angular's HttpClient echoes the XSRF-TOKEN cookie back as the X-XSRF-TOKEN header
    public static WebApplication UseApiAntiforgery(this WebApplication app)
    {
        app.Use(async (ctx, next) =>
        {
            var path = ctx.Request.Path;
            var isApi = path.StartsWithSegments("/api") && !path.StartsWithSegments("/api/hook");
            var antiforgery = ctx.RequestServices.GetRequiredService<IAntiforgery>();

            if (isApi && ctx.User.Identity?.IsAuthenticated == true)
            {
                if (HttpMethods.IsGet(ctx.Request.Method))
                {
                    var tokens = antiforgery.GetAndStoreTokens(ctx);
                    ctx.Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken!, new CookieOptions
                    {
                        HttpOnly = false,
                        SameSite = Microsoft.AspNetCore.Http.SameSiteMode.Strict,
                        Secure = ctx.Request.IsHttps,
                        Path = "/"
                    });
                }
                else if (!HttpMethods.IsHead(ctx.Request.Method) && !HttpMethods.IsOptions(ctx.Request.Method))
                {
                    if (!await antiforgery.IsRequestValidAsync(ctx))
                    {
                        ctx.Response.StatusCode = StatusCodes.Status400BadRequest;
                        await ctx.Response.WriteAsJsonAsync(new { error = "invalid_xsrf_token" });
                        return;
                    }
                }
            }

            await next();
        });
        return app;
    }
}
