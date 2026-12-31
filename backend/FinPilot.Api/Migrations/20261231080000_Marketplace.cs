using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace FinPilot.Api;

internal static class ProductImport
{
    // Only SQL placeholders or the escaped, embedded migration snapshot belong here.
    internal static string Sql(string parameter) => $"""
        INSERT INTO "Products" ("Id", "Version", "Type", "Provider", "Details")
        SELECT gen_random_uuid(), 1, item->>'type', item->>'provider', item
        FROM jsonb_array_elements(CAST({parameter} AS jsonb)) AS item
        ON CONFLICT DO NOTHING;
        """;
}

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261231080000_Marketplace")]
public partial class Marketplace : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Fail on pre-existing duplicates rather than deleting records referenced by bookmarks.
        migrationBuilder.Sql("""
            CREATE UNIQUE INDEX "UX_Products_Identity" ON "Products" (
                "Type",
                lower(regexp_replace("Provider", '[[:space:]]+', '', 'g')),
                lower(regexp_replace("Details"->>'name', '[[:space:]]+', '', 'g'))
            );
            """);
        using var reader = new StreamReader(typeof(Marketplace).Assembly.GetManifestResourceStream("Catalog20261231")!);
        migrationBuilder.Sql(ProductImport.Sql("'" + reader.ReadToEnd().Replace("'", "''") + "'"));
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Keep products and their IDs, including records edited since the import.
        migrationBuilder.Sql("""DROP INDEX "UX_Products_Identity";""");
    }
}
