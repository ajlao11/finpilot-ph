using System.Net;
using System.Net.Http.Json;
using FinPilot.Api.Data;
using FinPilot.Api.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

public class BrowserTests
{
    private sealed class Mailbox : IEmailSender<ApplicationUser>
    {
        public string? Confirmation { get; private set; }
        public string? Code { get; private set; }
        public Task SendConfirmationLinkAsync(ApplicationUser user, string email, string link)
        {
            Confirmation = WebUtility.HtmlDecode(link);
            return Task.CompletedTask;
        }
        public Task SendPasswordResetCodeAsync(ApplicationUser user, string email, string code)
        {
            Code = WebUtility.HtmlDecode(code);
            return Task.CompletedTask;
        }
        public Task SendPasswordResetLinkAsync(ApplicationUser user, string email, string link) =>
            throw new NotSupportedException();
    }

    [Fact]
    public async Task ProductionCookieConfirmationCsrfAndPasswordReset()
    {
        var mail = new Mailbox();
        var database = Guid.NewGuid().ToString();
        await using var app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Production");
            HostingTests.ConfigureSecrets(builder);
            builder.UseSetting("ConnectionStrings:DefaultConnection", "Host=localhost");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
                services.AddDbContext<ApplicationDbContext>(o => o.UseInMemoryDatabase(database));
                services.AddSingleton<IEmailSender<ApplicationUser>>(mail);
            });
        });
        using var client = app.CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
        var email = $"{database}@example.org";
        var credentials = new { email, password = Guid.NewGuid() + "Za1!" };
        const string login = "/api/auth/login?useCookies=true";
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync(login, credentials)).StatusCode);
        client.DefaultRequestHeaders.Add("X-FinPilot", "1");
        (await client.PostAsJsonAsync("/api/auth/register", credentials)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(login, credentials)).StatusCode);
        Assert.NotNull(mail.Confirmation);
        (await client.GetAsync(mail.Confirmation)).EnsureSuccessStatusCode();
        var signedIn = (await client.PostAsJsonAsync(login, credentials)).EnsureSuccessStatusCode();
        var flags = signedIn.Headers.GetValues("Set-Cookie").Any(header =>
            header.Contains("httponly", StringComparison.OrdinalIgnoreCase)
            && header.Contains("secure", StringComparison.OrdinalIgnoreCase)
            && header.Contains("samesite=strict", StringComparison.OrdinalIgnoreCase));
        Assert.True(flags);
        (await client.GetAsync("/api/auth/me")).EnsureSuccessStatusCode();
        client.DefaultRequestHeaders.Remove("X-FinPilot");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsync("/api/auth/logout-all", null)).StatusCode);
        client.DefaultRequestHeaders.Add("X-FinPilot", "1");
        (await client.PostAsJsonAsync("/api/auth/forgotPassword", new { email })).EnsureSuccessStatusCode();
        Assert.NotNull(mail.Code);
        var newPassword = Guid.NewGuid() + "Ab1!";
        (await client.PostAsJsonAsync("/api/auth/resetPassword", new { email, resetCode = mail.Code, newPassword })).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        using var fresh = app.CreateClient(new() { BaseAddress = new Uri("https://localhost") });
        fresh.DefaultRequestHeaders.Add("X-FinPilot", "1");
        (await fresh.PostAsJsonAsync(login, new { email, password = newPassword })).EnsureSuccessStatusCode();
        (await fresh.PostAsync("/api/auth/logout-all", null)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await fresh.GetAsync("/api/auth/me")).StatusCode);
    }
}
