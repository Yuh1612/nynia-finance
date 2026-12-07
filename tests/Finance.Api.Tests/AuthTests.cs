using System.Net;
using Finance.Api.Features.Auth;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Finance.Api.Tests;

public class FinanceFactory : WebApplicationFactory<Program>
{
    public string DataDir { get; } = Path.Combine(Path.GetTempPath(), "finance-tests-" + Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
    {
        builder.UseSetting("DATA_DIR", DataDir);
        builder.UseSetting("GOOGLE_CLIENT_ID", "test-client-id");
        builder.UseSetting("GOOGLE_CLIENT_SECRET", "test-secret");
        builder.UseSetting("ALLOWED_EMAIL", "owner@gmail.com");
    }
}

public class AuthTests(FinanceFactory factory) : IClassFixture<FinanceFactory>
{
    private HttpClient Client() => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    [Fact]
    public async Task Health_is_public()
    {
        var res = await Client().GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    [Fact]
    public async Task Me_without_session_returns_401_not_redirect()
    {
        var res = await Client().GetAsync("/api/me");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Unknown_api_route_is_404_not_spa_shell()
    {
        var res = await Client().GetAsync("/api/does-not-exist");
        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
    }

    [Fact]
    public async Task Login_redirects_to_google()
    {
        var res = await Client().GetAsync("/api/auth/login?returnUrl=/accounts");
        Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
        Assert.StartsWith("https://accounts.google.com/", res.Headers.Location!.ToString());
    }

    [Fact]
    public async Task Logout_requires_session()
    {
        var res = await Client().PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Theory]
    [InlineData("owner@gmail.com", true)]
    [InlineData("  Owner@Gmail.com ", true)]
    [InlineData("someone@gmail.com", false)]
    [InlineData(null, false)]
    [InlineData("", false)]
    public void Only_the_allowed_email_gets_in(string? email, bool expected) =>
        Assert.Equal(expected, AuthSetup.IsAllowed(email, "owner@gmail.com"));

    [Fact]
    public void Empty_allow_list_lets_nobody_in() =>
        Assert.False(AuthSetup.IsAllowed("owner@gmail.com", ""));

    [Theory]
    [InlineData("/accounts", "/accounts")]
    [InlineData(null, "/")]
    [InlineData("https://evil.com", "/")]
    [InlineData("//evil.com", "/")]
    [InlineData("/\\evil.com", "/")]
    public void Return_url_stays_on_site(string? input, string expected) =>
        Assert.Equal(expected, AuthEndpoints.SafeReturnUrl(input));
}
