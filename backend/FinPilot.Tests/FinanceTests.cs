using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FinPilot.Api;
using FinPilot.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

public class FinanceTests
{
    [Fact]
    public void AnnualEstimateUsesCentavosAndEnteredTax()
    {
        var account = new Account("Example", "bank", 100000, AnnualRate: 450, TaxRate: 2000);
        Assert.Equal((4500L, 3600L), account.EstimateInterest());
    }

    [Fact]
    public void MinimumsAndRounding()
    {
        var calculator = new DebtCalculator();
        DebtAccount[] debts = [new("a", 50, 100, null), new("b", 100, 0, 20)];
        Assert.Equal("insufficient", calculator.Calculate(new(debts, 19)).Status);
        var plan = calculator.Calculate(new(debts, 40));
        Assert.Equal(1, plan.Rows[0].Interest);
        Assert.Equal(20, plan.Rows[0].Allocations["a"]);
        Assert.Equal("a", Assert.Single(plan.UnknownMinimum));
        Assert.Equal(151, plan.Paid);
        Assert.Equal("paid", plan.Status);
    }

    [Fact]
    public void SavingsCapAndHorizon()
    {
        var projection = JsonSerializer.SerializeToElement(new Goal("Trip", 1100, 1000, 300, 1200).Project());
        Assert.Equal(90, projection.GetProperty("deposits").GetInt64());
        var stalled = JsonSerializer.SerializeToElement(new Goal("Trip", 1, 0, 0, 0).Project());
        Assert.False(stalled.GetProperty("reached").GetBoolean());
    }

    [Fact]
    public async Task PrivatePlanningAndRevocation()
    {
        var database = Guid.NewGuid().ToString();
        await using var app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:DefaultConnection", "Host=localhost");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
                services.AddDbContext<ApplicationDbContext>(options => options.UseInMemoryDatabase(database));
            });
        });
        using var client = app.CreateClient(new() { HandleCookies = false, AllowAutoRedirect = false });
        const string root = "/api/v1/";
        const string dashboard = root + "dashboard?month=2026-12";
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(dashboard)).StatusCode);
        async Task<JsonElement> Login()
        {
            client.DefaultRequestHeaders.Authorization = null;
            var credentials = new { email = $"{Guid.NewGuid()}@example.org", password = Guid.NewGuid() + "Aa1!" };
            (await client.PostAsJsonAsync("/api/auth/register", credentials)).EnsureSuccessStatusCode();
            var result = await client.PostAsJsonAsync("/api/auth/login", credentials);
            return await result.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<JsonElement>();
        }
        void Use(JsonElement session) => client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", session.GetProperty("accessToken").GetString());
        var alice = await Login();
        var bob = await Login();
        Use(alice);
        const string settings = root + "settings";
        var first = await client.GetFromJsonAsync<JsonElement>(settings);
        Assert.Equal(1, first.GetProperty("version").GetInt64());
        Assert.Equal(0, first.GetProperty("data").GetProperty("monthlyIncome").GetInt64());
        Assert.Equal("system", first.GetProperty("data").GetProperty("theme").GetString());
        foreach (var resource in new[] { "accounts", "bills", "expenses", "goals" })
            Assert.Empty((await client.GetFromJsonAsync<JsonElement[]>(root + resource))!);
        var initial = await client.GetFromJsonAsync<JsonElement>(dashboard);
        Assert.Equal(0, initial.GetProperty("totalSpending").GetInt64());
        Assert.Equal(0, initial.GetProperty("debt").GetInt64());
        var prefs = new Preferences(100, 500, "dark");
        (await client.PutAsJsonAsync(settings + "?version=1", prefs)).EnsureSuccessStatusCode();
        Use(bob);
        var own = await client.GetFromJsonAsync<JsonElement>(settings);
        Assert.Equal(0, own.GetProperty("data").GetProperty("monthlyDebtBudget").GetInt64());
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(settings + "?version=1",
            new { owner = "someone", monthlyDebtBudget = 0, monthlyIncome = 0, theme = "light" })).StatusCode);
        Use(alice);
        var again = await client.GetFromJsonAsync<JsonElement>(settings);
        Assert.Equal(500, again.GetProperty("data").GetProperty("monthlyIncome").GetInt64());
        async Task<string> Create(string kind, object data)
        {
            var result = await client.PostAsJsonAsync(root + kind, data);
            result.EnsureSuccessStatusCode();
            return result.Headers.Location!.ToString();
        }
        var card = new Account("Card", "credit", 200, 900, 300);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(root + "accounts",
            card with { Balance = -1 })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(root + "accounts",
            new { name = "Wallet", type = "wallet", balance = 100, owner = "someone" })).StatusCode);
        var path = await Create("accounts", card);
        await Create("accounts", new Account("Wallet", "wallet", 100));
        await Create("expenses", new Expense("Bus", "Travel", 30, new(2026, 12, 1)));
        await Create("bills", new Bill("Rent", 500, new(2026, 11, 30), true, ["2026-11"]));
        var goal = await Create("goals", new Goal("Trip", 100, 30, 20, 0));
        var summary = await client.GetFromJsonAsync<JsonElement>(dashboard);
        Assert.Equal(100, summary.GetProperty("liquid").GetInt64());
        Assert.Equal(700, summary.GetProperty("availableCredit").GetInt64());
        Assert.Equal(500, summary.GetProperty("unpaid").GetInt64());
        Assert.Equal(30, summary.GetProperty("spending").GetInt64());
        Assert.Equal(4, (await client.GetFromJsonAsync<JsonElement>(goal + "/projection")).GetProperty("months").GetInt32());
        Assert.Equal("paid", (await client.GetFromJsonAsync<JsonElement>(root + "debt?budget=300")).GetProperty("status").GetString());
        Use(bob);
        Assert.Empty((await client.GetFromJsonAsync<JsonElement[]>(root + "accounts"))!);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(goal + "/projection")).StatusCode);
        Assert.Equal(0, (await client.GetFromJsonAsync<JsonElement>(dashboard)).GetProperty("debt").GetInt64());
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync(path + "?version=1", card)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync(path + "?version=1")).StatusCode);
        Use(alice);
        (await client.PutAsJsonAsync(path + "?version=1", card)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Conflict, (await client.DeleteAsync(path + "?version=1")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(path + "?version=2")).StatusCode);
        (await client.PostAsync("/api/auth/logout-all", null)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(dashboard)).StatusCode);
        client.DefaultRequestHeaders.Authorization = null;
        var refresh = await client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = alice.GetProperty("refreshToken") });
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }
}
