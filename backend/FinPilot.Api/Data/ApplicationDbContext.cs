using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using FinPilot.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace FinPilot.Api.Data;

public class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<ApplicationUser>(options), IDataProtectionKeyContext
{
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<FinanceEntry> Entries => Set<FinanceEntry>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.Entity<Product>().HasIndex(p => new { p.Type, p.Provider });
        model.Entity<Product>().Property(p => p.Version).IsConcurrencyToken();
        model.Entity<Product>().Property(p => p.Details).HasColumnType("jsonb")
            .HasConversion(v => System.Text.Json.JsonSerializer.Serialize(v, System.Text.Json.JsonSerializerOptions.Web),
                v => System.Text.Json.JsonSerializer.Deserialize<ProductInput>(v, System.Text.Json.JsonSerializerOptions.Web)!);
        var entry = model.Entity<FinanceEntry>();
        entry.HasKey(x => new { x.Owner, x.Kind, x.Id });
        entry.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.Owner);
        entry.Property(x => x.Version).IsConcurrencyToken();
        entry.Property(x => x.Payload).HasColumnType("jsonb");
    }
}

public sealed class FinanceEntry
{
    public required string Owner { get; init; }
    public required string Kind { get; init; }
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Payload { get; set; }
    public DateTime Created { get; init; } = DateTime.UtcNow;
    public DateTime Updated { get; set; } = DateTime.UtcNow;
    public long Version { get; set; } = 1;
}
