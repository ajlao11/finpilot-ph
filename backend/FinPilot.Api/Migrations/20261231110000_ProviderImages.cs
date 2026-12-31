using FinPilot.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace FinPilot.Api.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261231110000_ProviderImages")]
public partial class ProviderImages : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // No card substitutions, ID changes or overrides of curated artwork.
        migrationBuilder.Sql("""
            UPDATE "Products" p
            SET "Details" = p."Details" || jsonb_build_object(
                'imageUrl', a.url, 'imageAlt', a.provider || ' logo', 'imageSource', a.source),
                "Version" = p."Version" + 1
            FROM (VALUES
                ('BDO', 'https://upload.wikimedia.org/wikipedia/commons/4/49/BDO_Unibank_%28logo%29.svg',
                    'https://commons.wikimedia.org/wiki/File:BDO_Unibank_%28logo%29.svg'),
                ('BPI', 'https://upload.wikimedia.org/wikipedia/commons/1/1a/Official_BPI_Logo.svg',
                    'https://commons.wikimedia.org/wiki/File:Official_BPI_Logo.svg'),
                ('Maya', 'https://upload.wikimedia.org/wikipedia/commons/e/e6/Maya_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:Maya_logo.svg'),
                ('GCash', 'https://upload.wikimedia.org/wikipedia/commons/5/52/GCash_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:GCash_logo.svg'),
                ('GoTyme Bank', 'https://upload.wikimedia.org/wikipedia/commons/d/d5/GoTyme_Bank_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:GoTyme_Bank_logo.svg'),
                ('RCBC', 'https://upload.wikimedia.org/wikipedia/commons/f/ff/RCBC_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:RCBC_logo.svg'),
                ('Grab', 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Grab_Logo.svg',
                    'https://commons.wikimedia.org/wiki/File:Grab_Logo.svg'),
                ('AUB', 'https://upload.wikimedia.org/wikipedia/commons/9/9b/Asia_United_Bank_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:Asia_United_Bank_logo.svg'),
                ('Maya Bank', 'https://upload.wikimedia.org/wikipedia/commons/e/e6/Maya_logo.svg',
                    'https://commons.wikimedia.org/wiki/File:Maya_logo.svg')
            ) AS a(provider,url,source)
            WHERE p."Type" IN ('bank','wallet') AND p."Provider" = a.provider
              AND p."Details"->>'imageUrl' IS NULL
              AND p."Details"->>'imageSource' IS NULL
              AND p."Details"->>'imageAlt' IS NULL;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Keep catalog data and any subsequent admin updates.
    }
}
