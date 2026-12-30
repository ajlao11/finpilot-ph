using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace FinPilot.Api;

public interface IFinanceData
{
    bool Valid();
    static bool Money(long amount) => amount is >= 0 and <= 1_000_000_000_000;
    static bool Label(string? value) => !string.IsNullOrWhiteSpace(value) && value.Length <= 80
        && !value.Any(char.IsControl) && value.Count(char.IsDigit) < 12 && value.Any(char.IsLetter);
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Account(string Name, string Type, long Balance, long? Limit = null,
    int? MonthlyRate = null, long? MinimumDue = null, int? CutoffDay = null, int? DueDay = null,
    string? Institution = null, bool Naffl = false, long? AnnualFee = null, int Points = 0,
    int AnnualRate = 0, int TaxRate = 0, CardPayment[]? Payments = null, string? LastFour = null, string? Network = null,
    long? StatementBalance = null, bool Archived = false) : IFinanceData
{
    public (long Gross, long Net) EstimateInterest()
    {
        var gross = (long)Math.Round(Balance * (decimal)AnnualRate / 10000m, MidpointRounding.AwayFromZero);
        var tax = (long)Math.Round(gross * (decimal)TaxRate / 10000m, MidpointRounding.AwayFromZero);
        return (gross, gross - tax);
    }

    public bool Valid() => IFinanceData.Label(Name) && IFinanceData.Money(Balance) &&
        (!Archived || Balance == 0) &&
        (LastFour == null || LastFour.Length == 4 && LastFour.All(char.IsAsciiDigit)) &&
        (Network == null || IFinanceData.Label(Network)) &&
        (StatementBalance == null || IFinanceData.Money(StatementBalance.Value)) &&
        (Institution == null || IFinanceData.Label(Institution)) && Points >= 0 &&
        AnnualFee is null or >= 0 and <= 1000000000000 && AnnualRate is >= 0 and <= 10000 &&
        TaxRate is >= 0 and <= 10000 && (Payments == null || Payments.Length <= 2000 &&
            Payments.All(p => p != null && p.Date != default && p.Amount > 0 && IFinanceData.Money(p.Amount))) &&
        (Type == "credit"
            ? Limit is > 0 and <= 1_000_000_000_000 && MonthlyRate is >= 0 and <= 10000
                && MinimumDue is null or >= 0 and <= 1_000_000_000_000
                && CutoffDay is null or >= 1 and <= 31 && DueDay is null or >= 1 and <= 31
            : Type is "wallet" or "bank" or "cash" or "debit" && Limit is null &&
                MonthlyRate is null && MinimumDue is null && CutoffDay is null && DueDay is null);
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Expense(string Name, string Category, long Amount, DateOnly Date, string Kind = "expense",
    Guid? AccountId = null, Guid? DestinationId = null) : IFinanceData
{
    public bool Valid() => AccountId == null && DestinationId == null && IFinanceData.Label(Name) && IFinanceData.Label(Category)
        && Amount > 0 && IFinanceData.Money(Amount) && Date != default && Kind is "expense" or "transfer" or "income";
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Bill(string Name, long Amount, DateOnly Start, bool Monthly, string[] PaidMonths,
    string Category = "Other", int? DueDay = null) : IFinanceData
{
    public bool Valid() => IFinanceData.Label(Name) && Amount > 0 && IFinanceData.Money(Amount)
        && IFinanceData.Label(Category) && DueDay is null or >= 1 and <= 31 && Start != default && PaidMonths is { Length: <= 1200 }
        && PaidMonths.Distinct().Count() == PaidMonths.Length
        && PaidMonths.All(m => Finance.Month(m, out var date) && Applies(date));

    public bool Applies(DateOnly month) => Start.AddDays(1 - Start.Day) == month || Monthly && Start <= month;
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Goal(string Name, long Target, long Saved, long MonthlyContribution, int AnnualNetRate, DateOnly? TargetDate = null,
    DateOnly? ContributionStart = null, CardPayment[]? Contributions = null) : IFinanceData
{
    public bool Valid() => IFinanceData.Label(Name) && Target > 0 && IFinanceData.Money(Target)
        && (Contributions == null || Contributions.Length <= 2000 && Contributions.All(c =>
            c != null && c.Date != default && c.Amount != 0 && c.Amount is >= -1000000000000 and <= 1000000000000))
        && IFinanceData.Money(Saved) && IFinanceData.Money(MonthlyContribution)
        && AnnualNetRate is >= 0 and <= 10000;

    public object Project()
    {
        long balance = Saved, deposits = 0, interest = 0;
        int months = 0;
        while (balance < Target && months < 600)
        {
            var gain = (long)Math.Round(balance * (decimal)AnnualNetRate / 120000m,
                MidpointRounding.AwayFromZero);
            var deposit = Math.Min(MonthlyContribution, Math.Max(0, Target - balance - gain));
            balance += gain + deposit;
            interest += gain;
            deposits += deposit;
            months++;
        }
        return new { reached = balance >= Target, months, balance, deposits, interest,
            assumptions = "Constant net annual bps, monthly compounding before capped month-end contributions. 600 month maximum." };
    }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record CardPayment(long Amount, DateOnly Date);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Preferences(long MonthlyDebtBudget, long MonthlyIncome, string Theme,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? ReminderDays = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Strategy = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? DisplayName = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string[]? Favorites = null) : IFinanceData
{
    public bool Valid() => IFinanceData.Money(MonthlyDebtBudget) && IFinanceData.Money(MonthlyIncome)
        && (DisplayName == null || IFinanceData.Label(DisplayName))
        && (Favorites == null || Favorites.Length <= 100 && Favorites.All(id => id is { Length: > 0 and <= 80 }
            && id.All(ch => char.IsAsciiLetterOrDigit(ch) || ch == '-')))
        && ReminderDays is null or 0 or 1 or 3 or 7 && Strategy is null or "avalanche" or "snowball"
        && Theme is "light" or "dark" or "system";
}

public static partial class Finance
{
    public static bool Month(string? value, out DateOnly month) =>
        DateOnly.TryParseExact(value + "-01", "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None, out month);

    private static string Owner(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Missing Identity user ID.");

    private static IQueryable<FinanceEntry> Mine(ApplicationDbContext db, ClaimsPrincipal user, string kind)
    {
        var owner = Owner(user);
        return db.Entries.Where(x => x.Owner == owner && x.Kind == kind);
    }

    private static T Read<T>(FinanceEntry row) => JsonSerializer.Deserialize<T>(row.Payload, JsonSerializerOptions.Web)!;
    private static object View<T>(FinanceEntry row) => new { row.Id, row.Version, row.Created, row.Updated,
        currency = "PHP", data = Read<T>(row) };

    private static void Resource<T>(RouteGroupBuilder api, string kind) where T : class, IFinanceData
    {
        var group = api.MapGroup("/" + kind);
        group.MapGet("/", async (ApplicationDbContext db, ClaimsPrincipal user, int? offset, int? limit) =>
        {
            if (offset < 0 || limit is < 1 or > 200) return Results.BadRequest();
            var rows = await Mine(db, user, kind).AsNoTracking().OrderBy(x => x.Created).ThenBy(x => x.Id)
                .Skip(offset ?? 0).Take(limit ?? 100).ToListAsync();
            return Results.Ok(rows.Select(View<T>));
        });
        group.MapGet("/{id:guid}", async (Guid id, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var row = await Mine(db, user, kind).SingleOrDefaultAsync(x => x.Id == id);
            return row is null ? Results.NotFound() : Results.Ok(View<T>(row));
        });
        // Give the generic body handlers concrete delegate signatures for Minimal APIs.
        Func<T, ApplicationDbContext, ClaimsPrincipal, Task<IResult>> createHandler = Create;
        Func<Guid, long, T, ApplicationDbContext, ClaimsPrincipal, Task<IResult>> replaceHandler = Replace;
        group.MapPost("/", createHandler);
        group.MapPut("/{id:guid}", replaceHandler);
        group.MapDelete("/{id:guid}", Remove);

        async Task<IResult> Create([Microsoft.AspNetCore.Mvc.FromBody] T data, ApplicationDbContext db, ClaimsPrincipal user)
        {
            if (!data.Valid()) return Results.BadRequest("Invalid " + kind + " fields.");
            var row = new FinanceEntry { Owner = Owner(user), Kind = kind,
                Payload = JsonSerializer.Serialize(data, JsonSerializerOptions.Web) };
            db.Entries.Add(row);
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateException ex) when (ex.InnerException is Npgsql.PostgresException { SqlState: "23505" })
            { return Results.Conflict(); }
            return Results.Created($"/api/v1/{kind}/{row.Id}", View<T>(row));
        }

        Task<IResult> Replace(Guid id, long version, [Microsoft.AspNetCore.Mvc.FromBody] T data,
            ApplicationDbContext db, ClaimsPrincipal user) => Change(id, version, data, db, user);
        Task<IResult> Remove(Guid id, long version, ApplicationDbContext db, ClaimsPrincipal user)
            => Change(id, version, null, db, user);

        async Task<IResult> Change(Guid id, long version, T? data, ApplicationDbContext db, ClaimsPrincipal user)
        {
            var row = await Mine(db, user, kind).SingleOrDefaultAsync(x => x.Id == id);
            if (row is null) return Results.NotFound();
            if (row.Version != version) return Results.Conflict();
            if (kind == "expenses" && Read<Expense>(row).AccountId != null) return Results.Conflict();
            if (data is null) db.Remove(row);
            else
            {
                if (!data.Valid()) return Results.BadRequest("Invalid " + kind + " fields.");
                row.Payload = JsonSerializer.Serialize(data, JsonSerializerOptions.Web);
                row.Version++;
                row.Updated = DateTime.UtcNow;
            }
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return data is null ? Results.NoContent() : Results.Ok(View<T>(row));
        }
    }

    private static async Task<FinanceEntry> SettingsFor(ApplicationDbContext db, ClaimsPrincipal user)
    {
        var settings = Mine(db, user, "settings");
        var existing = await settings.SingleOrDefaultAsync();
        if (existing != null) return existing;

        var row = new FinanceEntry
        {
            Owner = Owner(user), Kind = "settings", Id = Guid.Empty,
            Payload = JsonSerializer.Serialize(new Preferences(0, 0, "system"), JsonSerializerOptions.Web)
        };
        db.Entries.Add(row);
        try
        {
            await db.SaveChangesAsync();
            return row;
        }
        catch (DbUpdateException ex) when (ex.InnerException is Npgsql.PostgresException
            { SqlState: "23505", ConstraintName: "PK_Entries" })
        {
            // Another request initialized this owner's settings between the read and insert.
            db.Entry(row).State = EntityState.Detached;
            return await settings.SingleAsync();
        }
    }

    public static void MapFinance(this RouteGroupBuilder api)
    {
        api.MapProducts();
        MapCalendar(api);
        MapPostings(api);
        api.MapGet("/settings", async (ApplicationDbContext db, ClaimsPrincipal user) =>
            Results.Ok(View<Preferences>(await SettingsFor(db, user))));
        api.MapPut("/settings", async (long version, Preferences data, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            if (!data.Valid()) return Results.BadRequest("Invalid settings.");
            var row = await SettingsFor(db, user);
            if (version != row.Version) return Results.Conflict();
            row.Payload = JsonSerializer.Serialize(data, JsonSerializerOptions.Web);
            row.Updated = DateTime.UtcNow;
            row.Version++;
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.Ok(View<Preferences>(row));
        });
        Resource<Account>(api, "accounts");
        Resource<Goal>(api, "goals");
        Resource<Bill>(api, "bills");
        Resource<Expense>(api, "expenses");

        api.MapGet("/goals/{id:guid}/projection", async (Guid id, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var row = await Mine(db, user, "goals").SingleOrDefaultAsync(x => x.Id == id);
            return row is null ? Results.NotFound() : Results.Ok(Read<Goal>(row).Project());
        });

        api.MapGet("/debt", async (ApplicationDbContext db, ClaimsPrincipal user, DebtCalculator calculator,
            long budget, string? method) =>
        {
            var rows = await Mine(db, user, "accounts").AsNoTracking().OrderBy(x => x.Id).ToListAsync();
            var debts = rows.Select(x => (x.Id, Data: Read<Account>(x)))
                .Where(x => x.Data.Type == "credit" && x.Data.Balance > 0)
                .Select(x => new DebtAccount(x.Id.ToString(), x.Data.Balance, x.Data.MonthlyRate!.Value,
                    x.Data.MinimumDue)).ToArray();
            var request = new DebtRequest(debts, budget, method ?? "avalanche");
            var errors = calculator.Validate(request);
            return errors.Count > 0 ? Results.ValidationProblem(errors) : Results.Ok(calculator.Calculate(request));
        });

        api.MapGet("/dashboard", async (ApplicationDbContext db, ClaimsPrincipal user, string month) =>
        {
            if (!Month(month, out var date)) return Results.BadRequest("Use YYYY-MM.");
            var owner = Owner(user);
            var rows = await db.Entries.AsNoTracking().Where(x => x.Owner == owner).ToListAsync();
            IEnumerable<T> Items<T>(string kind) => rows.Where(x => x.Kind == kind).Select(Read<T>);
            var accounts = Items<Account>("accounts").Where(x => !x.Archived).ToArray();
            var cards = accounts.Where(x => x.Type == "credit").ToArray();
            var yields = accounts.Where(x => x.Type != "credit").Select(x => x.EstimateInterest()).ToArray();
            var debt = cards.Sum(x => x.Balance);
            var limit = cards.Sum(x => x.Limit!.Value);
            var bills = Items<Bill>("bills").Where(x => x.Applies(date)).ToArray();
            var expenses = Items<Expense>("expenses").Where(x => x.Kind == "expense" && x.Date.Year == date.Year &&
                x.Date.Month == date.Month).ToArray();
            var income = Items<Expense>("expenses").Where(x => x.Kind == "income" &&
                x.Date.Year == date.Year && x.Date.Month == date.Month).Sum(x => x.Amount);
            var liquid = accounts.Where(x => x.Type != "credit").Sum(x => x.Balance);
            var paid = bills.Where(x => x.PaidMonths.Contains(month)).ToArray();
            var goals = Items<Goal>("goals").ToArray();
            return Results.Ok(new { month, currency = "PHP", debt, limit, availableCredit = limit - debt,
                utilizationBps = limit == 0 ? (decimal?)null : Math.Round(debt * 10000m / limit),
                annualGrossInterest = yields.Sum(x => x.Gross), annualNetInterest = yields.Sum(x => x.Net),
                interestAssumptions = "Simple annual estimate on unchanged balances at entered rates and tax. No fees, tiers or promotions.",
                liquid, income, netWorth = liquid - debt, savings = income - expenses.Sum(x => x.Amount) - paid.Sum(x => x.Amount),
                billed = bills.Sum(x => x.Amount), unpaid = bills.Where(x => !x.PaidMonths.Contains(month)).Sum(x => x.Amount),
                spending = expenses.Sum(x => x.Amount),
                totalSpending = expenses.Sum(x => x.Amount) + paid.Sum(x => x.Amount),
                allCategories = expenses.Select(x => (x.Category, x.Amount)).Concat(paid.Select(x => (x.Category, x.Amount)))
                    .GroupBy(x => x.Category).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount)),
                categories = expenses.GroupBy(x => x.Category).ToDictionary(g => g.Key, g => g.Sum(x => x.Amount)),
                saved = goals.Sum(x => x.Saved), target = goals.Sum(x => x.Target),
                plannedContributions = goals.Where(x => x.Saved < x.Target).Sum(x => Math.Min(x.Target - x.Saved, x.MonthlyContribution)) });
        });

        api.MapGet("/catalog", (string? type, string? q) =>
        {
            var products = new[] {
                new { type = "credit", name = "BPI Rewards Card", source = "https://www.bpi.com.ph/personal/cards/credit-cards/bpi-blue-mastercard" },
                new { type = "wallet", name = "Maya Wallet", source = "https://www.maya.ph/" },
                new { type = "wallet", name = "GCash", source = "https://www.gcash.com/" }
            };
            return Results.Ok(new { checkedDate = "2026-12-28",
                limitations = "Static starter directory. Verify eligibility, fees and terms with provider. No approval guaranteed.",
                products = products.Where(x => (type == null || x.type == type)
                    && x.name.Contains(q ?? "", StringComparison.OrdinalIgnoreCase)) });
        });
    }
}
