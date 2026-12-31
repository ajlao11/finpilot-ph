using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace FinPilot.Api;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261231100000_ProductTerms")]
public partial class ProductTerms : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        static string Snapshot(string name)
        {
            using var stream = typeof(ProductTerms).Assembly.GetManifestResourceStream(name)!;
            using var reader = new StreamReader(stream);
            return "'" + reader.ReadToEnd().Replace("'", "''") + "'";
        }

        // Exact snapshot comparison protects manually maintained terms and keeps favorites intact.
        migrationBuilder.Sql($"""
            WITH seeds AS (
                SELECT value FROM jsonb_array_elements({Snapshot("Catalog20261231")}::jsonb)
                UNION
                SELECT value FROM jsonb_array_elements({Snapshot("Review20261231")}::jsonb)
            )
            UPDATE "Products" p
            SET "Details" = p."Details" || (patch->'fields'), "Version" = p."Version" + 1
            FROM jsonb_array_elements({Snapshot("Benefits20261231")}::jsonb) patch
            WHERE p."Type" = 'credit' AND p."Provider" = patch->>'provider'
              AND p."Details"->>'name' = patch->>'name'
              AND p."Details" IN (SELECT value FROM seeds)
              AND NOT (p."Details" @> (patch->'fields'));
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Do not revert verified terms or overwrite newer administrator changes.
    }
}
