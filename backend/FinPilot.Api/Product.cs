using System.Security.Claims;
using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

namespace FinPilot.Api;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record ProductInput(string Name, string Provider, string Type, string Source, DateOnly? Verified,
    string Conditions, long? AnnualFee = null, string? Rewards = null, string? Cashback = null,
    string? Travel = null, string? Eligibility = null, string? Advantages = null, string? Disadvantages = null,
    int? BaseRate = null, int? PromoRate = null, long? BalanceLimit = null)
{
    public bool Valid() => IFinanceData.Label(Name) && IFinanceData.Label(Provider)
        && Type is "credit" or "wallet" or "bank"
        && Uri.TryCreate(Source, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.UserInfo == ""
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
            await db.Products.AsNoTracking().Where(p => type == null || p.Type == type).OrderBy(p => p.Provider).ToListAsync());
        var admin = api.MapGroup("/products").RequireAuthorization("catalog-admin");
        admin.MapPost("/", async (ProductInput data, ApplicationDbContext db) =>
        {
            if (!data.Valid()) return Results.BadRequest();
            var product = new Product { Type = data.Type, Provider = data.Provider, Details = data };
            db.Products.Add(product);
            await db.SaveChangesAsync();
            return Results.Created("/api/v1/products", product);
        });
        admin.MapPut("/{id:guid}", (Guid id, long version, ProductInput data, ApplicationDbContext db) =>
            Edit(id, version, data, db));
        admin.MapDelete("/{id:guid}", (Guid id, long version, ApplicationDbContext db) =>
            Edit(id, version, null, db));
    }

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
        return data == null ? Results.NoContent() : Results.Ok(product);
    }
}
