using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;

namespace Finance.Api.Features.Auth;

public static class AuthSetup
{
    public const string PictureClaim = "picture";

    public static IServiceCollection AddFinanceAuth(this IServiceCollection services, IConfiguration config, IHostEnvironment env)
    {
        var allowedEmail = config["ALLOWED_EMAIL"] ?? "";

        services.AddAuthentication(o =>
            {
                // Challenges hit the cookie handler (401); only /api/auth/login challenges Google explicitly
                o.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
            })
            .AddCookie(o =>
            {
                o.Cookie.Name = "fin_session";
                o.Cookie.HttpOnly = true;
                o.Cookie.SameSite = SameSiteMode.Lax;
                o.Cookie.SecurePolicy = env.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
                o.ExpireTimeSpan = TimeSpan.FromDays(30);
                o.SlidingExpiration = true;
                // The SPA handles 401/403 itself; never redirect API calls to Google
                o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
                o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
            })
            .AddGoogle(o =>
            {
                o.ClientId = config["GOOGLE_CLIENT_ID"] ?? "";
                o.ClientSecret = config["GOOGLE_CLIENT_SECRET"] ?? "";
                o.ClaimActions.MapJsonKey(PictureClaim, "picture");
                if (env.IsDevelopment())
                {
                    // Local dev runs on plain http://localhost; Google's callback is a top-level GET, so Lax is enough
                    o.CorrelationCookie.SameSite = SameSiteMode.Lax;
                    o.CorrelationCookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                }
                o.Events.OnTicketReceived = ctx =>
                {
                    var email = ctx.Principal?.FindFirstValue(ClaimTypes.Email);
                    if (!IsAllowed(email, allowedEmail))
                    {
                        ctx.Response.Redirect("/denied");
                        ctx.HandleResponse();
                    }
                    return Task.CompletedTask;
                };
                o.Events.OnRemoteFailure = ctx =>
                {
                    ctx.Response.Redirect("/login?error=1");
                    ctx.HandleResponse();
                    return Task.CompletedTask;
                };
            });

        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }

    public static bool IsAllowed(string? email, string allowedEmail) =>
        !string.IsNullOrWhiteSpace(email)
        && !string.IsNullOrWhiteSpace(allowedEmail)
        && string.Equals(email.Trim(), allowedEmail.Trim(), StringComparison.OrdinalIgnoreCase);
}
