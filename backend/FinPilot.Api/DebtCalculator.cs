namespace FinPilot.Api;

public sealed record DebtAccount(string Id, long Balance, int MonthlyRate, long? MinimumDue);
public sealed record DebtRequest(DebtAccount[] Accounts, long Budget, string Method = "avalanche");
public sealed record DebtMonth(int Month, long Interest, long Payment, long Remaining,
    Dictionary<string, long> Allocations);
public sealed record DebtResult(string Status, IReadOnlyList<DebtMonth> Rows, long Interest,
    long Paid, long Remaining, string[] UnknownMinimum)
{
    public string Assumptions => "Fixed monthly rates and minimums, no new charges, interest before payments. Unknown minimums modeled as zero. Check issuer statements.";
}

/// <summary>Centavo-based monthly estimate. Not an issuer daily-interest calculation.</summary>
public sealed class DebtCalculator
{
    private const long MaxMoney = 1_000_000_000_000L;
    private sealed class WorkingDebt(DebtAccount source)
    {
        public string Id { get; } = source.Id;
        public long Balance { get; set; } = source.Balance;
        public int Rate { get; } = source.MonthlyRate;
        public long? Min { get; } = source.MinimumDue;
    }

    public Dictionary<string, string[]> Validate(DebtRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (r.Accounts is null || r.Accounts.Length > 50)
            errors["accounts"] = ["Supply at most 50 debts."];
        else if (r.Accounts.Any(a => a is null || string.IsNullOrWhiteSpace(a.Id) ||
                 a.Id.Length > 100 || a.Balance < 0 || a.Balance > MaxMoney ||
                 a.MonthlyRate is < 0 or > 10_000 ||
                 a.MinimumDue is < 0 or > MaxMoney) ||
                 r.Accounts.Select(a => a.Id).Distinct().Count() != r.Accounts.Length)
            errors["accounts"] = ["Accounts must have unique IDs, valid centavo amounts and basis-point rates."];
        if (r.Budget < 0 || r.Budget > MaxMoney) errors["budget"] = ["Invalid budget."];
        if (r.Method is not ("avalanche" or "snowball")) errors["method"] = ["Unknown strategy."];
        return errors;
    }

    public DebtResult Calculate(DebtRequest request)
    {
        var debts = request.Accounts.Where(a => a.Balance > 0).Select(a => new WorkingDebt(a)).ToList();
        var unknown = debts.Where(a => a.Min is null).Select(a => a.Id).ToArray();
        var rows = new List<DebtMonth>();
        long paid = 0, interest = 0;
        long Remaining() => debts.Sum(a => a.Balance);
        DebtResult Result(string status) => new(status, rows, interest, paid, Remaining(), unknown);
        if (Remaining() == 0) return Result("paid");
        if (request.Budget <= 0) return Result("insufficient");
        for (var month = 1; month <= 600; month++)
        {
            var active = debts.Where(a => a.Balance > 0).ToList();
            var fees = active.ToDictionary(a => a.Id,
                a => (long)Math.Round(a.Balance * (decimal)a.Rate / 10_000m, 0,
                    MidpointRounding.AwayFromZero));
            var monthInterest = fees.Values.Sum();
            var minimum = active.Sum(a => Math.Min(a.Balance + fees[a.Id], a.Min ?? 0));
            if (request.Budget < minimum || request.Budget <= monthInterest) return Result("insufficient");
            foreach (var a in active) a.Balance += fees[a.Id];
            var left = request.Budget;
            var allocations = new Dictionary<string, long>();
            foreach (var a in active)
            {
                var p = Math.Min(a.Balance, a.Min ?? 0);
                a.Balance -= p; left -= p; allocations[a.Id] = p;
            }
            var ordered = request.Method == "avalanche"
                ? active.OrderByDescending(a => a.Rate).ThenBy(a => a.Balance)
                : active.OrderBy(a => a.Balance).ThenByDescending(a => a.Rate);
            foreach (var a in ordered)
            {
                var p = Math.Min(left, a.Balance);
                a.Balance -= p; left -= p; allocations[a.Id] += p;
            }
            var payment = request.Budget - left;
            paid += payment; interest += monthInterest;
            rows.Add(new(month, monthInterest, payment, Remaining(), allocations));
            if (Remaining() == 0) return Result("paid");
        }
        return Result("horizon");
    }
}
