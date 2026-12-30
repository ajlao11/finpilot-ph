using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace FinPilot.Api;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Posting(Expense Entry, long Version, long? DestinationVersion);

public static partial class Finance
{
    static void MapPostings(RouteGroupBuilder api)
    {
        api.MapPost("/postings", async (Posting request, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var e = request.Entry;
            if (e == null || e.AccountId == null || e.AccountId == e.DestinationId ||
                (e.Kind == "transfer") != e.DestinationId.HasValue ||
                e.Date > DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)) ||
                !(e with { AccountId = null, DestinationId = null }).Valid()) return Results.BadRequest();
            var rows = await Mine(db, user, "accounts")
                .Where(r => r.Id == e.AccountId || r.Id == e.DestinationId).ToListAsync();
            var source = rows.SingleOrDefault(x => x.Id == e.AccountId);
            var destination = rows.SingleOrDefault(x => x.Id == e.DestinationId);
            if (source == null || (e.DestinationId != null && destination == null)) return Results.NotFound();
            if (source.Version != request.Version || destination?.Version != request.DestinationVersion)
                return Results.Conflict();

            bool Adjust(FinanceEntry row, long amount)
            {
                var account = Read<Account>(row);
                if (account.Archived || account.Type == "credit" && e.Kind != "expense") return false;
                var balance = account.Balance + (account.Type == "credit" ? -amount : amount);
                if (!IFinanceData.Money(balance)) return false;
                row.Payload = JsonSerializer.Serialize(account with { Balance = balance }, JsonSerializerOptions.Web);
                row.Updated = DateTime.UtcNow;
                row.Version++;
                return true;
            }
            if (!Adjust(source, e.Kind == "income" ? e.Amount : -e.Amount) ||
                destination != null && !Adjust(destination, e.Amount)) return Results.BadRequest();

            var entry = new FinanceEntry { Owner = Owner(user), Kind = "expenses",
                Payload = JsonSerializer.Serialize(e, JsonSerializerOptions.Web) };
            db.Entries.Add(entry);
            // One SaveChanges commits all balance versions and the log entry atomically.
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.Ok(View<Expense>(entry));
        });
    }
}
