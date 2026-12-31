using FinPilot.Api;
using FinPilot.Api.Data;
using FinPilot.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.BearerToken;
using System.Threading.RateLimiting;

var migrate = args is ["--migrate"];
var builder = WebApplication.CreateBuilder(migrate ? [] : args);
var database = Hosting.Database(builder.Configuration, builder.Environment.IsStaging());
if (migrate)
{
    if (!builder.Environment.IsStaging())
        throw new InvalidOperationException("The beta migration command only runs in Staging.");
    var options = new DbContextOptionsBuilder<ApplicationDbContext>()
        .UseNpgsql(database.ConnectionString, pg => pg.CommandTimeout(180)).Options;
    await using var db = new ApplicationDbContext(options);
    await db.Database.OpenConnectionAsync();
    if (db.Database.GetDbConnection().Database != database.Database)
        throw new InvalidOperationException("Migration target mismatch.");
    await db.Database.MigrateAsync();
    return;
}
Hosting.Configure(builder);
builder.Services.AddDbContext<ApplicationDbContext>(o => o.UseNpgsql(database.ConnectionString));
builder.Services.AddHttpClient("Mail", c => c.Timeout = TimeSpan.FromSeconds(15))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

// Identity and authentication
builder.Services.AddIdentityApiEndpoints<ApplicationUser>()
    .AddEntityFrameworkStores<ApplicationDbContext>();

builder.Services.AddAuthorization(options => options.AddPolicy("catalog-admin", policy =>
    policy.RequireAuthenticatedUser().RequireAssertion(context =>
        context.User.FindFirstValue(ClaimTypes.NameIdentifier) is { } id &&
        builder.Configuration.GetSection("CatalogAdmins").Get<string[]>()?.Contains(id) == true)));
builder.Logging.AddFilter("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.Warning);
builder.Services.Configure<IdentityOptions>(o =>
{
    o.SignIn.RequireConfirmedEmail = !builder.Environment.IsDevelopment()
        || builder.Configuration.GetValue<bool>("Mail:RequireConfirmation");
});
builder.Services.AddTransient<IEmailSender<ApplicationUser>, IdentityMail>();
builder.Services.Configure<BearerTokenOptions>(IdentityConstants.BearerScheme, options =>
{
    options.BearerTokenExpiration = TimeSpan.FromMinutes(15);
    options.RefreshTokenExpiration = TimeSpan.FromDays(7);
});
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    if (!builder.Environment.IsDevelopment())
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = false;
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("identity", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1) }));
});

// Application services
builder.Services.AddSingleton<DebtCalculator>();

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("LocalExpo", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:8081",
                "http://localhost:19006")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// Middleware
if (app.Environment.IsDevelopment())
{
    app.UseCors("LocalExpo");
}

else
{
    if (app.Services.GetService<ForwardedHeadersOptions>() is { } forwarding)
        app.UseForwardedHeaders(forwarding);
    var trustedHost = Hosting.MailOrigin(app.Configuration).Host;
    app.Use(async (context, next) =>
    {
        var host = context.Request.Host.Host;
        if (!string.Equals(host, trustedHost, StringComparison.OrdinalIgnoreCase) &&
            !(host == "healthcheck.railway.app" && context.Request.Path.StartsWithSegments("/health")))
        {
            context.Response.StatusCode = 400;
            return;
        }
        await next();
    });
    app.UseHsts();
    app.Use(async (context, next) =>
    {
        if (!context.Request.IsHttps && context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = 400;
            return;
        }
        await next();
    });
}
app.UseRateLimiter();
// Cross-origin forms cannot set a custom header. Production has no cross-origin CORS policy.
app.Use(async (context, next) =>
{
    var request = context.Request;
    if (!builder.Environment.IsDevelopment() && request.Path.StartsWithSegments("/api")
        && !HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method)
        && request.Headers["X-FinPilot"] != "1")
    {
        context.Response.StatusCode = 403;
        return;
    }
    await next();
});
app.UseAuthentication();
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (context.User.Identity?.IsAuthenticated == true)
    {
        var manager = context.RequestServices.GetRequiredService<SignInManager<ApplicationUser>>();
        if (await manager.ValidateSecurityStampAsync(context.User) is null)
        {
            // Expire an obsolete browser cookie so a password reset cannot block the next login.
            if (context.Request.Cookies.ContainsKey(".AspNetCore.Identity.Application"))
                await manager.SignOutAsync();
            context.Response.StatusCode = 401;
            return;
        }
    }
    await next();
});
app.UseAuthorization();
// Bind browser writes to the account that loaded the screen, even across tabs.
app.Use(async (context, next) =>
{
    if (context.Request.Headers.TryGetValue("X-FinPilot-User", out var expected)
        && expected != context.User.FindFirstValue(ClaimTypes.NameIdentifier))
    {
        context.Response.StatusCode = 401;
        return;
    }
    await next();
});

// Authentication endpoints
app.MapGroup("/api/auth")
    .RequireRateLimiting("identity")
    .MapIdentityApi<ApplicationUser>();

app.MapPost("/api/auth/logout-all", async (ClaimsPrincipal principal,
    UserManager<ApplicationUser> users, SignInManager<ApplicationUser> sessions) =>
{
    var user = await users.GetUserAsync(principal);
    if (user is null) return Results.Unauthorized();
    if (!(await users.UpdateSecurityStampAsync(user)).Succeeded) return Results.Conflict();
    await sessions.SignOutAsync();
    return Results.NoContent();
}).RequireAuthorization();

app.MapGroup("/api/v1").RequireAuthorization().MapFinance();

// Current authenticated user
app.MapGet("/api/auth/me", async (
    ClaimsPrincipal principal,
    UserManager<ApplicationUser> userManager) =>
{
    var user = await userManager.GetUserAsync(principal);

    if (user is null)
        return Results.Unauthorized();

    return Results.Ok(new
    {
        user.Id,
        user.Email
    });
})
.RequireAuthorization();

// Health check
app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    mode = "authenticated-planner"
}));

app.MapGet("/health/ready", async (ApplicationDbContext db,
    Microsoft.AspNetCore.DataProtection.IDataProtectionProvider protection, CancellationToken aborted) =>
{
    using var deadline = CancellationTokenSource.CreateLinkedTokenSource(aborted);
    deadline.CancelAfter(TimeSpan.FromSeconds(5));
    try
    {
        if ((await db.Database.GetPendingMigrationsAsync(deadline.Token)).Any())
            return Results.StatusCode(503);
        var probe = protection.CreateProtector("PUNDO.readiness");
        probe.Unprotect(probe.Protect(new byte[] { 1 }));
        return Results.Ok(new { status = "ready" });
    }
    catch (Exception)
    {
        return Results.StatusCode(503);
    }
});

// Debt strategy
app.MapPost("/api/strategy/debt", (
    DebtRequest request,
    DebtCalculator calculator) =>
{
    var errors = calculator.Validate(request);

    if (errors.Count > 0)
        return Results.ValidationProblem(errors);

    return Results.Ok(calculator.Calculate(request));
})
.RequireAuthorization();


app.Run();

public partial class Program { }
