# Explore image coverage

Checked 2026-12-31 against local PostgreSQL and the signed-in Edge smoke test on an isolated copy of the catalog.

| Product type | Listings | Loaded images | Placeholders |
| --- | ---: | ---: | ---: |
| Credit | 202 | 0 | 202 |
| Bank | 27 | 17 | 10 |
| Wallet | 6 | 4 | 2 |
| Total | 235 | 21 | 214 |

The original catalog contained zero image URLs. The local API binary also predated the image fields. Migration `20261231110000_ProviderImages` fills empty metadata on matching bank and wallet rows. It retains IDs, increments product versions and leaves saved favorites untouched. Restart older API builds with the updated product model before applying this migration.

## Attribution

The following source records describe the reuse basis for each wordmark. PNGs in `assets/providers` were rasterized at 400 px wide without changing proportions. All trademarks remain with their respective owners. Identification does not imply sponsorship or approval. Public-domain classifications refer to the graphic as listed by Commons. For CC BY 4.0, see the [license](https://creativecommons.org/licenses/by/4.0/).

| Source record | Credit | Commons listing |
| --- | --- | --- |
| [BDO](https://commons.wikimedia.org/wiki/File:BDO_Unibank_%28logo%29.svg) | Banco de Oro | Public domain, simple logo |
| [BPI](https://commons.wikimedia.org/wiki/File:Official_BPI_Logo.svg) | Bank of the Philippine Islands | CC BY 4.0 |
| [Maya](https://commons.wikimedia.org/wiki/File:Maya_logo.svg) | Maya Bank, Inc. and PayMaya Philippines, Inc. | CC BY 4.0 |
| [GCash](https://commons.wikimedia.org/wiki/File:GCash_logo.svg) | Moonrivers | Public domain, simple logo |
| [GoTyme Bank](https://commons.wikimedia.org/wiki/File:GoTyme_Bank_logo.svg) | GoTyme Bank | Public domain, simple logo |
| [RCBC](https://commons.wikimedia.org/wiki/File:RCBC_logo.svg) | RCBC | Public domain, simple logo |
| [Grab](https://commons.wikimedia.org/wiki/File:Grab_Logo.svg) | Grab Holdings Inc. | Public domain, simple logo |
| [AUB](https://commons.wikimedia.org/wiki/File:Asia_United_Bank_logo.svg) | Asia United Bank | Public domain, simple logo |

Maya and Maya Bank share the Maya wordmark. Product details include the source, attribution and applicable license link. Exact source URLs resolve to local files through `src/ui/provider-assets.ts`. Two upstream downloads initially returned HTTP 429 and succeeded on retry. Bundled logos have no runtime dependency on these hosts.

## Remaining gaps

No reusable exact-product artwork was verified for the 202 credit cards. No provider logo is substituted for card artwork. The remaining 12 bank and wallet products belong to BanKo (1), CIMB Bank PH (2), Coins.ph (1), MariBank (1), OwnBank (1), PalawanPay (2), Tonik (3) and UNO Digital Bank (1). A matching openly reusable mark was not verified for these providers. An unrelated group or regional mark was excluded.

Use the [catalog API](API_DOCUMENTATION.md#explore-artwork) to attach newly authorized artwork to existing IDs. Review the exact product name, network, tier, design and rights before updating a card.

## Verification

The browser test visits each page in both tabs, matches IDs to API rows, waits for image load completion and checks visible artwork replaces the fallback. It checks the fallback for every remaining row. The integration test reopens the database in a new application host and verifies every original ID and image URL. The local product ID checksum was identical before and after the data update.
