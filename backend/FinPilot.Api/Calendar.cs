using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace FinPilot.Api;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record Reminder(string Name, DateOnly Start, string Category, string Repeat, long? Amount) : IFinanceData
{
    public bool Valid() => IFinanceData.Label(Name) && Start != default &&
        Category is "income" or "subscription" or "fee" or "custom" or "saving" &&
        Repeat is "once" or "monthly" or "yearly" && (Amount == null || IFinanceData.Money(Amount.Value));
}

public static partial class Finance
{
    record Occurrence(Guid Id, DateOnly Date, string Name, string Category, long? Amount, string Status, string Source);

    static void MapCalendar(RouteGroupBuilder api)
    {
        Resource<Reminder>(api, "events");
        api.MapGet("/export", async (ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var owner = Owner(user);
            var rows = await db.Entries.AsNoTracking().Where(x => x.Owner == owner).ToListAsync();
            return Results.Ok(rows.Select(x => new { x.Kind, x.Id, x.Version, data = JsonSerializer.Deserialize<JsonElement>(x.Payload) }));
        });
        api.MapGet("/calendar", async (DateOnly from, DateOnly to, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            if (to < from || to.DayNumber - from.DayNumber > 366) return Results.BadRequest();
            var owner = Owner(user);
            var rows = await db.Entries.AsNoTracking().Where(x => x.Owner == owner &&
                (x.Kind == "goals" || x.Kind == "events" || x.Kind == "accounts" || x.Kind == "bills")).ToListAsync();
            var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
            var events = new List<Occurrence>();
            for (var month = from.AddDays(1 - from.Day); month <= to;)
            {
                var key = month.ToString("yyyy-MM", System.Globalization.CultureInfo.InvariantCulture);
                foreach (var row in rows)
                {
                    void Add(int? day, string name, string category, long? amount, string status)
                    {
                        if (day == null) return;
                        var date = month.AddDays(Math.Min(day.Value, DateTime.DaysInMonth(month.Year, month.Month)) - 1);
                        if (date < from || date > to) return;
                        events.Add(new(row.Id, date, name, category, amount,
                            status == "unpaid" && date < today ? "overdue" : status, row.Kind));
                    }
                    if (row.Kind == "accounts")
                    {
                        var card = Read<Account>(row);
                        if (card.Archived || card.Type != "credit") continue;
                        Add(card.CutoffDay, card.Name, "cutoff", null, "estimated");
                        Add(card.DueDay, card.Name, "payment", card.MinimumDue, "estimated");
                    }
                    else if (row.Kind == "goals")
                    {
                        var goal = Read<Goal>(row);
                        if (goal.ContributionStart is DateOnly start && start.AddDays(1 - start.Day) <= month &&
                            goal.Saved < goal.Target && goal.MonthlyContribution > 0)
                        {
                            var paid = goal.Contributions?.Where(c => c.Date.Year == month.Year && c.Date.Month == month.Month)
                                .Sum(c => c.Amount) ?? 0;
                            var due = Math.Min(goal.Target - goal.Saved, goal.MonthlyContribution - Math.Max(0, paid));
                            if (due > 0) Add(start.Day, goal.Name, "saving", due, "planned");
                        }
                    }
                    else if (row.Kind == "bills")
                    {
                        var bill = Read<Bill>(row);
                        if (bill.Applies(month)) Add(bill.DueDay ?? bill.Start.Day, bill.Name, "bill", bill.Amount,
                            bill.PaidMonths.Contains(key) ? "paid" : "unpaid");
                    }
                    else
                    {
                        var e = Read<Reminder>(row);
                        var first = e.Start.AddDays(1 - e.Start.Day);
                        if (month == first || month > first && (e.Repeat == "monthly" ||
                            e.Repeat == "yearly" && month.Month == first.Month))
                            Add(e.Start.Day, e.Name, e.Category, e.Amount, "planned");
                    }
                }
                if (month.Year == to.Year && month.Month == to.Month) break;
                month = month.AddMonths(1);
            }
            return Results.Ok(events.OrderBy(x => x.Date).ThenBy(x => x.Name));
        });
    }
}
