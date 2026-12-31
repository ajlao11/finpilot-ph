using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace FinPilot.Api;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261231090000_CatalogReview")]
public partial class CatalogReview : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        static string Snapshot(string resource)
        {
            using var reader = new StreamReader(typeof(CatalogReview).Assembly.GetManifestResourceStream(resource)!);
            return "'" + reader.ReadToEnd().Replace("'", "''") + "'";
        }

        var review = Snapshot("Review20261231");
        // Only revise untouched originals. A manually edited row keeps its ID and terms.
        migrationBuilder.Sql($"""
            UPDATE "Products" p
            SET "Details" = revision, "Version" = p."Version" + 1
            FROM jsonb_array_elements({Snapshot("Catalog20261231")}::jsonb) original,
                 jsonb_array_elements({review}::jsonb) revision
            WHERE p."Version" = 1 AND p."Details" = original
              AND original->>'provider' = revision->>'provider'
              AND original->>'type' = revision->>'type'
              AND original->>'name' = revision->>'name';
            """);
        migrationBuilder.Sql(ProductImport.Sql(review));
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Intentionally retain the shared catalog and bookmark targets.
    }
}
