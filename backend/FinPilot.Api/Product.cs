using System.Text.Json;
using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

namespace FinPilot.Api;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record ProductInput(string Name, string Provider, string Type, string Source, DateOnly? Verified,
    string Conditions, long? AnnualFee = null, string? Rewards = null, string? Cashback = null,
    string? Travel = null, string? Eligibility = null, string? Advantages = null, string? Disadvantages = null,
    int? BaseRate = null, int? PromoRate = null, long? BalanceLimit = null,
    string? Network = null, string? Tier = null, string? Category = null,
    long? SupplementaryFee = null, string? Waiver = null, long? MinimumIncome = null,
    string? Redemption = null, string? Lounge = null, string? Insurance = null,
    int? ForeignFeeBps = null, string? Installments = null, string? Dining = null,
    string? Shopping = null, string? ApplicationUrl = null, string? TermsSource = null,
    string? BenefitSource = null, string Status = "unverified", DateOnly? Checked = null,
    string? Crediting = null, string? Fees = null, string? DepositInsurance = null,
    string? Promotion = null, DateOnly? PromoEnd = null, long? MinimumBalance = null,
    string? ImageUrl = null, string? ImageAlt = null, string? ImageSource = null)
{
    private static bool Link(string? value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == "https" &&
        !string.IsNullOrEmpty(uri.Host) && uri.UserInfo == "" && value.Length <= 2048;

    public bool Valid() => IFinanceData.Label(Name) && IFinanceData.Label(Provider)
        && Type is "credit" or "wallet" or "bank"
        && ((ImageUrl == null && ImageAlt == null && ImageSource == null)
            || (Link(ImageUrl) && Link(ImageSource) && !string.IsNullOrWhiteSpace(ImageAlt) && ImageAlt.Length <= 300))
        && Link(Source) && (ApplicationUrl == null || Link(ApplicationUrl))
        && (TermsSource == null || Link(TermsSource)) && (BenefitSource == null || Link(BenefitSource))
        && Status is "active" or "legacy" or "discontinued" or "unverified"
        && (Status == "unverified" || Verified.HasValue)
        && (Checked == null || Checked <= DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)))
        && MinimumBalance is null or >= 0 and <= 1000000000000
        && (MinimumBalance == null || BalanceLimit == null || MinimumBalance <= BalanceLimit)
        && SupplementaryFee is null or >= 0 and <= 1000000000000
        && MinimumIncome is null or >= 0 and <= 1000000000000
        && ForeignFeeBps is null or >= 0 and <= 10000
        && (PromoRate == null || !string.IsNullOrWhiteSpace(Promotion))
        && !string.IsNullOrWhiteSpace(Conditions)
        && (Verified == null || Verified <= DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)))
        && AnnualFee is null or >= 0 and <= 1000000000000 && BalanceLimit is null or >= 0 and <= 1000000000000
        && BaseRate is null or >= 0 and <= 10000 && PromoRate is null or >= 0 and <= 10000;
}

public sealed class Product
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public long Version { get; set; } = 1;
    public required string Type { get; set; }
    public required string Provider { get; set; }
    public required ProductInput Details { get; set; }
}

public static class ProductsApi
{
    public static void MapProducts(this RouteGroupBuilder api)
    {
        api.MapGet("/products", async (ApplicationDbContext db, string? type) =>
            await db.Products.AsNoTracking().Where(p => type == null || p.Type == type).OrderBy(p => p.Provider).ThenBy(p => p.Id).ToListAsync());
        var admin = api.MapGroup("/products").RequireAuthorization("catalog-admin");
        // The unique index also handles concurrent imports and ordinary admin CRUD.
        admin.MapPost("/import", async (ProductInput[] items, ApplicationDbContext db) =>
        {
            if (items.Length is 0 or > 1000 || items.Any(p => p == null || !p.Valid()))
                return Results.BadRequest("Check catalog fields and verification dates.");
            var json = JsonSerializer.Serialize(items, JsonSerializerOptions.Web);
            var inserted = await db.Database.ExecuteSqlRawAsync(ProductImport.Sql("{0}"), json);
            return Results.Ok(new { inserted, skipped = items.Length - inserted });
        });
        admin.MapPost("/", async (ProductInput data, ApplicationDbContext db) =>
        {
            if (!data.Valid()) return Results.BadRequest();
            var product = new Product { Type = data.Type, Provider = data.Provider, Details = data };
            db.Products.Add(product);
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateException ex) when (Duplicate(ex)) { return Results.Conflict(); }
            return Results.Created("/api/v1/products", product);
        });
        admin.MapPut("/{id:guid}", (Guid id, long version, ProductInput data, ApplicationDbContext db) =>
            Edit(id, version, data, db));
        admin.MapDelete("/{id:guid}", (Guid id, long version, ApplicationDbContext db) =>
            Edit(id, version, null, db));
    }

    private static bool Duplicate(DbUpdateException ex) => ex.InnerException is
        Npgsql.PostgresException { SqlState: "23505", ConstraintName: "UX_Products_Identity" };

    private static async Task<IResult> Edit(Guid id, long version, ProductInput? data, ApplicationDbContext db)
    {
        var product = await db.Products.FindAsync(id);
        if (product == null) return Results.NotFound();
        if (product.Version != version) return Results.Conflict();
        if (data == null) db.Remove(product);
        else
        {
            if (!data.Valid()) return Results.BadRequest();
            product.Type = data.Type;
            product.Provider = data.Provider;
            product.Details = data;
            product.Version++;
        }
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
        catch (DbUpdateException ex) when (Duplicate(ex)) { return Results.Conflict(); }
        return data == null ? Results.NoContent() : Results.Ok(product);
    }
}
