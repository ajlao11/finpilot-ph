using System.Diagnostics;
using System.Net.Http.Json;
using FinPilot.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;
using Xunit;

public sealed class LocalDatabaseFactAttribute : FactAttribute
{
    public LocalDatabaseFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("FINPILOT_TEST_POSTGRES") != "1")
            Skip = "Opt in to isolated PostgreSQL with FINPILOT_TEST_POSTGRES=1";
    }
}

public class PostgresTests
{
    [LocalDatabaseFact]
    [Trait("Database", "PostgreSQL")]
    public async Task MigrateAndExerciseClient()
    {

        var config = new ConfigurationBuilder().AddUserSecrets<Program>().AddEnvironmentVariables().Build();
        var cs = new NpgsqlConnectionStringBuilder(config.GetConnectionString("DefaultConnection"));
        Assert.Contains(cs.Host, new[] { "localhost", "127.0.0.1" });
        Assert.Equal(15433, cs.Port);
        cs.Database = "finpilot_test_" + Guid.NewGuid().ToString("N");
        WebApplicationFactory<Program> CreateHost() => new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:DefaultConnection", cs.ConnectionString);
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
                services.AddDbContext<ApplicationDbContext>(o => o.UseNpgsql(cs.ConnectionString));
            });
        });
        await using var app = CreateHost();
        app.UseKestrel(0);
        using var client = app.CreateClient();
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(cs.Database, db.Database.GetDbConnection().Database);
        await db.Database.MigrateAsync();
        Assert.Empty(await db.Database.GetPendingMigrationsAsync());
        await db.Database.OpenConnectionAsync();
        Assert.Equal(17, ((NpgsqlConnection)db.Database.GetDbConnection()).PostgreSqlVersion.Major);
        // Grant one synthetic account access by its server-issued ID.
        using var admin = app.CreateClient();
        var credentials = new { email = $"{Guid.NewGuid()}@example.org", password = Guid.NewGuid() + "Az1!" };
        (await admin.PostAsJsonAsync("/api/auth/register", credentials)).EnsureSuccessStatusCode();
        (await admin.PostAsJsonAsync("/api/auth/login?useCookies=true", credentials)).EnsureSuccessStatusCode();
        var userId = await db.Users.Select(u => u.Id).SingleAsync();
        app.Services.GetRequiredService<IConfiguration>()["CatalogAdmins:0"] = userId;
        var snapshot = await db.Products.AsNoTracking().ToArrayAsync();
        Assert.Equal(235, snapshot.Length);
        Assert.Equal(21, snapshot.Count(p => p.Details.ImageUrl != null));
        Assert.Equal(49L + 21, snapshot.Sum(p => p.Version - 1));
        var eastWest = snapshot.Single(p => p.Provider == "EastWest" && p.Details.Name == "Visa Platinum");
        Assert.Equal(400000L, eastWest.Details.AnnualFee);
        Assert.Equal("Cashback", eastWest.Details.Category);
        Assert.Contains("1,250", eastWest.Details.Disadvantages);
        Assert.All(snapshot, p => Assert.True(p.Details.Valid(), p.Provider + " " + p.Details.Name));
        var batch = snapshot.Select(p => p.Details).ToArray();
        for (int attempt = 0; attempt < 2; attempt++)
        {
            var imported = await admin.PostAsJsonAsync("/api/v1/products/import", batch);
            imported.EnsureSuccessStatusCode();
            var counts = await imported.Content.ReadFromJsonAsync<Dictionary<string,int>>();
            Assert.Equal(0, counts!["inserted"]);
        }
        Assert.Equal(snapshot.Length, await db.Products.CountAsync());
        var example = new { name = "Synthetic account", provider = "Example", type = "bank",
            baseRate = 0, conditions = "Test only", source = "https://example.org/", verified = (string?)null };
        var illustrated = example with { name = "Image fixture" };
        var media = new { illustrated.name, illustrated.provider, illustrated.type, illustrated.conditions, illustrated.source,
            imageUrl = "https://example.org/logo.png", imageAlt = "Example logo", imageSource = "https://example.org/media" };
        Assert.Equal(System.Net.HttpStatusCode.BadRequest,
            (await admin.PostAsJsonAsync("/api/v1/products", media with { imageSource = "" })).StatusCode);
        Assert.Equal(System.Net.HttpStatusCode.BadRequest,
            (await admin.PostAsJsonAsync("/api/v1/products", media with { imageUrl = "http://example.org/image" })).StatusCode);
        var created = await admin.PostAsJsonAsync("/api/v1/products", example);
        created.EnsureSuccessStatusCode();
        var product = await db.Products.AsNoTracking().SingleAsync(p => p.Provider == "Example");
        var duplicate = await admin.PostAsJsonAsync("/api/v1/products", example with { provider = " EXAMPLE " });
        Assert.Equal(System.Net.HttpStatusCode.Conflict, duplicate.StatusCode);
        var mixed = await admin.PostAsJsonAsync("/api/v1/products/import", new[] {
            example, example with { name = "Invalid", source = "http://example.org/" } });
        Assert.Equal(System.Net.HttpStatusCode.BadRequest, mixed.StatusCode);
        var addition = new { example.provider, example.type, example.conditions, example.source, example.baseRate,
            media.imageUrl, media.imageSource, media.imageAlt, name = "Imported test" };
        var response = await admin.PostAsJsonAsync("/api/v1/products/import", new[] { addition, addition });
        response.EnsureSuccessStatusCode();
        var inserted = await db.Products.AsNoTracking().SingleAsync(p => p.Provider == "Example" && p.Id != product.Id);
        Assert.Equal(media.imageUrl, inserted.Details.ImageUrl);
        Assert.Equal(media.imageAlt, inserted.Details.ImageAlt);
        Assert.Equal(media.imageSource, inserted.Details.ImageSource);
        var importedPath = "/api/v1/products/" + inserted.Id;
        (await admin.PutAsJsonAsync(importedPath + "?version=1", addition with { baseRate = 250 })).EnsureSuccessStatusCode();
        (await admin.PostAsJsonAsync("/api/v1/products/import", new[] { addition })).EnsureSuccessStatusCode();
        Assert.Equal(250, (await db.Products.AsNoTracking().SingleAsync(p => p.Id == inserted.Id)).Details.BaseRate);
        (await admin.DeleteAsync(importedPath + "?version=2")).EnsureSuccessStatusCode();
        Assert.Equal(example.name, product.Details.Name);
        var path = "/api/v1/products/" + product.Id;
        (await admin.PutAsJsonAsync(path + "?version=1", example)).EnsureSuccessStatusCode();
        (await admin.DeleteAsync(path + "?version=2")).EnsureSuccessStatusCode();
        var start = new ProcessStartInfo("node") { UseShellExecute = false, RedirectStandardError = true };
        start.ArgumentList.Add(Path.GetFullPath("../../../../../tests/api-smoke.mjs", AppContext.BaseDirectory));
        start.ArgumentList.Add(client.BaseAddress!.GetLeftPart(UriPartial.Authority));

        using var smoke = Process.Start(start)!;
        var errors = await smoke.StandardError.ReadToEndAsync();
        await smoke.WaitForExitAsync();
        Assert.True(smoke.ExitCode == 0, string.Join("\n", errors.Split('\n')
            .Where(line => line.Contains("Browser stage") || line.Contains("web-smoke.mjs:") || line.Contains("api-smoke.mjs:") || line.Contains("Request failed") || line.Contains("status:"))));
        app.Services.GetRequiredService<Microsoft.Extensions.Hosting.IHostApplicationLifetime>().StopApplication();
        await using var fresh = CreateHost();
        using var freshClient = fresh.CreateClient();
        using var freshScope = fresh.Services.CreateScope();
        var reopened = freshScope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(cs.Database, reopened.Database.GetDbConnection().Database);
        var persisted = await reopened.Products.AsNoTracking().ToDictionaryAsync(p=>p.Id);
        foreach (var original in snapshot)
            Assert.Equal(original.Details.ImageUrl, persisted[original.Id].Details.ImageUrl);
        Assert.Contains("Updated", (await reopened.Entries.SingleAsync(e => e.Kind == "events")).Payload);
    }
}
