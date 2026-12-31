# Philippine product marketplace review

Reviewed 31 December 2026, Asia/Manila. This is the researched import snapshot. Later administrator changes can alter the live counts.

## Diagnosis and delivery

The development database had applied InitialIdentity and FinanceEntries only. Products was absent. The API had no page limit, and the separate credit and savings screens filtered just five and four bundled examples respectively. The old three-entry starter directory was another independent list. Missing catalog data and disconnected screens caused the short list. Filters could only narrow those lists.

Applied ProductDirectory, Marketplace and CatalogReview to the local finpilot database. The first import inserted 216 products. A follow-up review added 19 and revised 34 untouched rows without replacing IDs. ProductTerms added more benefit evidence for 15 matching records. No user records or administrator settings were changed by these migrations.

## Scope

- 235 listings across 29 provider labels. A provider label can identify a wallet or partner brand as well as a bank.
- 202 credit or credit-adjacent records. 157 active listings from 17 issuers, 37 unresolved, one legacy and seven discontinued.
- 27 deposit products, including 14 digital savings listings (13 active, one unresolved) and 13 traditional savings entries. Six e-wallets are counted separately.
- Among active cards, 134 have identified networks, 84 have explicit PHP annual fees, 75 have first supplementary fee amounts, 32 have annual income thresholds and 59 have application information links. Some application links lead to provider instructions or forms. Twelve deposit listings have numeric base rates.
- Active means listed on a provider product page, current consumer directory or published application material. An invitation, affiliation or separate financial relationship may be required. This does not certify applications are open to every consumer. A fee schedule alone was insufficient to infer current issuance. Affinity listings without clear enrollment evidence are flagged. This review cannot establish that every Philippine card is present.
- Missing terms display as unverified. Confirm current availability, fees, insurance, interest tiers, promo windows and application requirements with the provider. The 90-day stale indicator is a PUNDO review reminder. No live rates, application submission, guaranteed benefits or approval. No provider artwork was copied.

## Coverage by provider

| Provider | Active cards | Unverified credit | Legacy or discontinued | Deposits | Wallets |
|---|---:|---:|---:|---:|---:|
| AUB | 5 | 0 | 0 | 0 | 1 |
| Atome | 0 | 1 | 0 | 0 | 0 |
| BDO | 21 | 0 | 0 | 3 | 0 |
| BPI | 11 | 0 | 1 | 10 | 0 |
| BanKo | 0 | 0 | 0 | 1 | 0 |
| Bank of Commerce | 4 | 1 | 0 | 0 | 0 |
| CIMB Bank PH | 0 | 0 | 0 | 2 | 0 |
| Chinabank | 12 | 0 | 0 | 0 | 0 |
| Coins.ph | 0 | 0 | 0 | 0 | 1 |
| EastWest | 15 | 0 | 0 | 0 | 0 |
| GCash | 0 | 0 | 0 | 0 | 1 |
| GoTyme Bank | 0 | 0 | 0 | 1 | 0 |
| Grab | 0 | 0 | 0 | 0 | 1 |
| HSBC | 4 | 1 | 0 | 0 | 0 |
| LANDBANK | 2 | 0 | 0 | 0 | 0 |
| MariBank | 1 | 0 | 0 | 1 | 0 |
| Maya | 0 | 0 | 0 | 0 | 1 |
| Maya Bank | 2 | 0 | 0 | 1 | 0 |
| Maybank | 8 | 0 | 0 | 0 | 0 |
| Metrobank | 9 | 6 | 0 | 0 | 0 |
| OwnBank | 0 | 0 | 0 | 1 | 0 |
| PNB | 16 | 0 | 0 | 0 | 0 |
| PalawanPay | 0 | 0 | 0 | 1 | 1 |
| RCBC | 20 | 4 | 7 | 2 | 0 |
| Security Bank | 3 | 2 | 0 | 0 | 0 |
| Tonik | 0 | 0 | 0 | 3 | 0 |
| UNO Digital Bank | 0 | 0 | 0 | 1 | 0 |
| UnionBank | 23 | 22 | 0 | 0 | 0 |
| Zed | 1 | 0 | 0 | 0 | 0 |

## Verification queue

Confirm new issuance directly for the following products. Some are available only to existing customers, lack current enrollment evidence or are credit-adjacent products. The provider source index below includes links for each listing.

- **Atome** — Atome Card.
- **Bank of Commerce** — Cash Installment Card.
- **HSBC** — Gold Visa Cash Back.
- **Metrobank** — Hype Visa, Rewards Plus Visa, Toyota Mastercard, Platinum Mastercard, Travel Platinum Visa, Femme Signature Visa.
- **OwnBank** — Own It.
- **RCBC** — YGC Rewards Plus Visa Classic, YGC Rewards Plus Visa Gold, YGC Rewards Plus Black Platinum, UnionPay Diamond.
- **Security Bank** — Gold Mastercard, Wave Mastercard.
- **UnionBank** — Reserve Visa Infinite, Shell Power Visa Gold, Grab Platinum Mastercard, U Visa Platinum, Miles+ Classic, Assumption Alumni Association Visa, De La Salle Alumni Visa, La Salle Greenhills Visa, World Wide Fund Visa, Couples for Christ Foundation for Family and Life Visa, Southwestern University Alumni Foundation Visa, Ateneo Alumni Association Visa, University of the Philippines Alumni Association Visa, Don Bosco Alumni Association Visa, Mapfre Insular Visa, Burgoo Visa, The North Face Visa, Insular Life Visa, Home Depot Visa, Riviera Golf Club Visa, Suy Sing Visa, Cebu Parklane International Hotel Visa.

Security Bank specifically marks Gold and Wave as unavailable. BPI's Amore Platinum transition is recorded as legacy. The RCBC co-brand discontinuation notice takes precedence over its fee table. Own It needs fresh pricing evidence. Some public sites and dynamic catalogs could not be verified completely, including UnionDigital. Bank-specific promotions, annual fee waivers and premium access conditions need continuing review. Avoid extrapolating a fee from a nearby tier or annualizing a monthly charge.

## Operation and testing

Explore reads the complete authenticated products response, applies search, filters and rate ordering, then shows 12 records per page. Use Reset to clear filters. Favorites persist in the owner's settings. Comparisons retain two selections across pages and filters within a tab. Refresh retrieves new administrator changes. The old example file is not a runtime data source.

All 23 Node tests and six .NET tests passed, including the isolated PostgreSQL 17 and Edge flow. TypeScript, the web export, Release API build and EF model check passed. Headless Edge compared every rendered ID with the API over 17 credit pages and three savings/wallet pages, then checked provider, fee, favorites persistence, comparison, details and rate ordering. PostgreSQL tests covered repeat imports, duplicates, invalid input, unauthorized writes and preservation of an updated rate after reimport. No live product application, public deployment or physical-device testing was performed.

See [API documentation](API_DOCUMENTATION.md) for imports and updates and [test instructions](TEST_RESULTS.md) for reproduction.

## Product and source index

Each number links to an official provider page or document. Terms and application references accompany the primary source when available. Cards marked unverified should not be counted as open for applications.

| Provider | Product | Type | Status | Sources |
|---|---|---|---|---|
| Atome | Atome Card | credit | unverified | [1][s1] |
| AUB | Classic Mastercard | credit | active | [2][s2] [3][s3] [4][s4] |
| AUB | Easy Mastercard | credit | active | [2][s2] [3][s3] [4][s4] |
| AUB | Gold Mastercard | credit | active | [5][s5] [3][s3] [4][s4] |
| AUB | HelloMoney | wallet | active | [6][s6] |
| AUB | NEWSTAR & IMART Credit Card | credit | active | [7][s7] |
| AUB | Platinum Mastercard | credit | active | [5][s5] [3][s3] [4][s4] |
| Bank of Commerce | Cash Installment Card | credit | unverified | [8][s8] [9][s9] |
| Bank of Commerce | Classic Mastercard | credit | active | [9][s9] |
| Bank of Commerce | Gold Mastercard | credit | active | [9][s9] |
| Bank of Commerce | Platinum Mastercard | credit | active | [9][s9] |
| Bank of Commerce | World Mastercard | credit | active | [9][s9] |
| BanKo | TODO Savings | bank | active | [10][s10] |
| BDO | American Express Blue | credit | active | [11][s11] |
| BDO | American Express Cashback | credit | active | [12][s12] |
| BDO | American Express Explorer | credit | active | [13][s13] |
| BDO | American Express Platinum | credit | active | [14][s14] |
| BDO | ATM Savings | bank | active | [15][s15] |
| BDO | Bench Mastercard | credit | active | [16][s16] [17][s17] |
| BDO | Diners Club International | credit | active | [18][s18] [17][s17] |
| BDO | Diners Club Premiere | credit | active | [19][s19] |
| BDO | Installment Card | credit | active | [20][s20] |
| BDO | JCB Gold | credit | active | [21][s21] [17][s17] |
| BDO | JCB Lucky Cat | credit | active | [22][s22] [17][s17] |
| BDO | JCB Platinum | credit | active | [23][s23] |
| BDO | Junior Savers | bank | active | [24][s24] |
| BDO | Mastercard Gold | credit | active | [25][s25] [17][s17] |
| BDO | Mastercard Platinum | credit | active | [26][s26] |
| BDO | Mastercard ShopMore | credit | active | [27][s27] [17][s17] |
| BDO | Mastercard Standard | credit | active | [28][s28] [17][s17] |
| BDO | Passbook Savings | bank | active | [29][s29] |
| BDO | UnionPay Diamond | credit | active | [30][s30] |
| BDO | UnionPay Gold | credit | active | [31][s31] [17][s17] |
| BDO | Visa Classic | credit | active | [32][s32] [17][s17] |
| BDO | Visa Gold | credit | active | [33][s33] [17][s17] |
| BDO | Visa Platinum | credit | active | [34][s34] |
| BDO | Visa Signature | credit | active | [35][s35] |
| BPI | Amore Cashback Card | credit | active | [36][s36] [37][s37] [38][s38] |
| BPI | Amore Platinum Credit Card | credit | legacy | [39][s39] |
| BPI | Edge Card | credit | active | [36][s36] [37][s37] [40][s40] |
| BPI | Free+ Card | credit | active | [36][s36] [37][s37] |
| BPI | Gold Rewards Card | credit | active | [36][s36] [37][s37] [40][s40] |
| BPI | Jumpstart | bank | active | [41][s41] |
| BPI | Maxi One | bank | active | [41][s41] |
| BPI | Maxi-Saver | bank | active | [41][s41] |
| BPI | MySaveUp | bank | active | [41][s41] |
| BPI | Omni Card | credit | active | [36][s36] [37][s37] |
| BPI | Padala Moneyger | bank | active | [41][s41] |
| BPI | Pamana Padala | bank | active | [41][s41] |
| BPI | Pamana Savings | bank | active | [41][s41] |
| BPI | Petron BPI Card | credit | active | [36][s36] [37][s37] |
| BPI | Platinum Rewards Card | credit | active | [36][s36] [37][s37] [40][s40] |
| BPI | Regular Savings | bank | active | [41][s41] |
| BPI | Rewards Card | credit | active | [36][s36] [37][s37] [40][s40] |
| BPI | Robinsons Cashback Card | credit | active | [36][s36] [37][s37] [42][s42] |
| BPI | Saver-Plus | bank | active | [41][s41] |
| BPI | SaveUp | bank | active | [41][s41] |
| BPI | Signature Card | credit | active | [36][s36] [37][s37] [40][s40] |
| BPI | Signature Wealth Card | credit | active | [36][s36] [37][s37] |
| Chinabank | @home Visa Platinum | credit | active | [43][s43] |
| Chinabank | Cash Rewards Mastercard | credit | active | [43][s43] [44][s44] |
| Chinabank | Destinations Platinum Mastercard | credit | active | [43][s43] [45][s45] |
| Chinabank | Destinations World Dollar Mastercard | credit | active | [43][s43] |
| Chinabank | Destinations World Mastercard | credit | active | [43][s43] |
| Chinabank | Freedom Mastercard | credit | active | [43][s43] [46][s46] |
| Chinabank | Landers Executive Visa Signature | credit | active | [43][s43] |
| Chinabank | Platinum Mastercard | credit | active | [43][s43] |
| Chinabank | Prime Mastercard | credit | active | [43][s43] |
| Chinabank | Velvet Visa Signature | credit | active | [43][s43] |
| Chinabank | Wealth World Elite Mastercard | credit | active | [43][s43] |
| Chinabank | World Mastercard | credit | active | [43][s43] |
| CIMB Bank PH | GSave | bank | active | [47][s47] |
| CIMB Bank PH | UpSave | bank | active | [48][s48] |
| Coins.ph | Peso Wallet | wallet | active | [49][s49] |
| EastWest | Dolce Vita Titanium Mastercard | credit | active | [50][s50] |
| EastWest | EveryDay Titanium Mastercard | credit | active | [50][s50] |
| EastWest | foodpanda Visa | credit | active | [51][s51] |
| EastWest | Gold Mastercard | credit | active | [50][s50] |
| EastWest | JCB Gold | credit | active | [50][s50] |
| EastWest | JCB Platinum | credit | active | [50][s50] |
| EastWest | Platinum Mastercard | credit | active | [50][s50] [52][s52] |
| EastWest | Priority Visa Infinite | credit | active | [53][s53] |
| EastWest | Privilege Classic Mastercard | credit | active | [50][s50] |
| EastWest | Puregold Always Panalo Visa | credit | active | [54][s54] |
| EastWest | Singapore Airlines KrisFlyer Platinum Mastercard | credit | active | [50][s50] |
| EastWest | Singapore Airlines KrisFlyer World Mastercard | credit | active | [50][s50] |
| EastWest | Visa Gold | credit | active | [50][s50] |
| EastWest | Visa Platinum | credit | active | [50][s50] [55][s55] |
| EastWest | Visa Privilege Classic | credit | active | [50][s50] |
| GCash | GCash Wallet | wallet | active | [56][s56] |
| GoTyme Bank | GoalSave | bank | active | [57][s57] |
| Grab | GrabPay Wallet | wallet | active | [58][s58] |
| HSBC | Gold Visa Cash Back | credit | unverified | [59][s59] [60][s60] |
| HSBC | Live+ Credit Card | credit | active | [61][s61] [60][s60] [62][s62] |
| HSBC | Premier Mastercard | credit | active | [62][s62] [60][s60] |
| HSBC | Premier Travel Card | credit | active | [62][s62] [60][s60] [63][s63] |
| HSBC | Red Platinum Mastercard | credit | active | [59][s59] [60][s60] [62][s62] |
| LANDBANK | Classic Mastercard | credit | active | [64][s64] [65][s65] |
| LANDBANK | Gold Mastercard | credit | active | [64][s64] [65][s65] |
| MariBank | Mari Credit Card | credit | active | [66][s66] |
| MariBank | MariBank Savings | bank | active | [67][s67] |
| Maya | Maya Wallet | wallet | active | [68][s68] |
| Maya Bank | Landers Cashback Everywhere | credit | active | [69][s69] [70][s70] |
| Maya Bank | Maya Black | credit | active | [69][s69] [71][s71] [72][s72] |
| Maya Bank | Maya Savings | bank | active | [73][s73] |
| Maybank | Gold Mastercard | credit | active | [74][s74] [75][s75] |
| Maybank | Manchester United Credit Card | credit | active | [74][s74] |
| Maybank | Platinum Mastercard | credit | active | [74][s74] [75][s75] |
| Maybank | Standard Mastercard | credit | active | [74][s74] [75][s75] |
| Maybank | Visa Classic | credit | active | [74][s74] [75][s75] |
| Maybank | Visa Gold | credit | active | [74][s74] [75][s75] |
| Maybank | Visa Infinite | credit | active | [74][s74] [75][s75] |
| Maybank | Visa Platinum | credit | active | [74][s74] [75][s75] |
| Metrobank | Cashback Visa | credit | active | [76][s76] [77][s77] [78][s78] |
| Metrobank | Dollar Platinum | credit | active | [79][s79] |
| Metrobank | Femme Signature Visa | credit | unverified | [77][s77] |
| Metrobank | Hype Card | credit | active | [79][s79] [80][s80] |
| Metrobank | Hype Visa | credit | unverified | [80][s80] |
| Metrobank | M Free | credit | active | [79][s79] [77][s77] [81][s81] |
| Metrobank | Platinum Mastercard | credit | unverified | [77][s77] |
| Metrobank | PSBank Credit Mastercard | credit | active | [79][s79] [77][s77] |
| Metrobank | Rewards Plus Visa | credit | unverified | [77][s77] |
| Metrobank | Titanium Mastercard | credit | active | [79][s79] [77][s77] [82][s82] |
| Metrobank | Toyota Mastercard | credit | unverified | [77][s77] |
| Metrobank | Toyota Platinum Card | credit | active | [79][s79] [77][s77] |
| Metrobank | Travel Platinum Visa | credit | unverified | [77][s77] |
| Metrobank | Travel Signature Visa | credit | active | [79][s79] [77][s77] |
| Metrobank | World Mastercard | credit | active | [79][s79] [77][s77] |
| OwnBank | Own It | bank | unverified | [83][s83] |
| PalawanPay | PalaSave | bank | active | [84][s84] |
| PalawanPay | PalawanPay Wallet | wallet | active | [85][s85] |
| PNB | AAXS Platinum Mastercard | credit | active | [86][s86] |
| PNB | Alturas Visa | credit | active | [86][s86] |
| PNB | Cashback Titanium Mastercard | credit | active | [86][s86] |
| PNB | Essentials Mastercard | credit | active | [86][s86] |
| PNB | ICAAA Platinum Mastercard | credit | active | [86][s86] |
| PNB | Jewelmer Platinum Mastercard | credit | active | [86][s86] |
| PNB | LSGHAA Platinum Mastercard | credit | active | [86][s86] |
| PNB | PAL Mabuhay Miles Now Mastercard | credit | active | [86][s86] |
| PNB | PAL Mabuhay Miles Platinum Mastercard | credit | active | [86][s86] |
| PNB | PAL Mabuhay Miles World Mastercard | credit | active | [86][s86] |
| PNB | Platinum Mastercard | credit | active | [86][s86] |
| PNB | The Travel Club Platinum Mastercard | credit | active | [86][s86] |
| PNB | UnionPay Diamond | credit | active | [86][s86] |
| PNB | Visa Classic | credit | active | [86][s86] |
| PNB | Visa Gold | credit | active | [86][s86] |
| PNB | Ze-Lo Mastercard | credit | active | [86][s86] |
| RCBC | AirAsia Classic | credit | active | [87][s87] [88][s88] |
| RCBC | AirAsia Platinum | credit | active | [87][s87] [88][s88] |
| RCBC | Airmiles Visa Signature | credit | active | [87][s87] [88][s88] |
| RCBC | Black Card Platinum Mastercard (Dollar) | credit | active | [87][s87] [88][s88] |
| RCBC | Black Card Platinum Mastercard (Peso) | credit | active | [87][s87] [88][s88] |
| RCBC | Classic JCB | credit | active | [87][s87] [88][s88] |
| RCBC | Classic Mastercard | credit | active | [87][s87] [88][s88] |
| RCBC | Diamond Card Platinum Mastercard | credit | active | [87][s87] [88][s88] |
| RCBC | DiskarTech BDA | bank | active | [89][s89] |
| RCBC | DiskarTech Regular Savings Account | bank | active | [89][s89] |
| RCBC | Flex Gold Visa | credit | active | [87][s87] [88][s88] |
| RCBC | Flex Visa | credit | active | [87][s87] [88][s88] [90][s90] |
| RCBC | Fully Booked Mastercard | credit | discontinued | [91][s91] |
| RCBC | Gold JCB | credit | active | [87][s87] [88][s88] |
| RCBC | Gold Mastercard | credit | active | [87][s87] [88][s88] |
| RCBC | HBC Mastercard | credit | discontinued | [91][s91] |
| RCBC | Hexagon Club Priority | credit | active | [87][s87] [88][s88] |
| RCBC | Hexagon Club Privilege | credit | active | [87][s87] [88][s88] |
| RCBC | JCB Platinum | credit | active | [87][s87] [88][s88] |
| RCBC | Landmark Anson’s Mastercard | credit | active | [87][s87] [88][s88] |
| RCBC | LJC Mastercard | credit | discontinued | [91][s91] |
| RCBC | Mango Mastercard | credit | discontinued | [91][s91] |
| RCBC | Phoenix Mastercard | credit | discontinued | [91][s91] |
| RCBC | Sta. Lucia Mall Mastercard | credit | discontinued | [91][s91] |
| RCBC | UnionPay Diamond | credit | unverified | [88][s88] |
| RCBC | Visa Infinite | credit | active | [87][s87] [88][s88] |
| RCBC | Visa Infinite Dollar | credit | active | [87][s87] [88][s88] |
| RCBC | Wilcon Mastercard | credit | discontinued | [91][s91] |
| RCBC | World Mastercard | credit | active | [87][s87] [88][s88] |
| RCBC | YGC Rewards Plus Black Platinum | credit | unverified | [87][s87] [88][s88] |
| RCBC | YGC Rewards Plus Visa Classic | credit | unverified | [87][s87] [88][s88] |
| RCBC | YGC Rewards Plus Visa Gold | credit | unverified | [87][s87] [88][s88] |
| RCBC | ZALORA Credit Card | credit | active | [87][s87] [88][s88] |
| Security Bank | Complete Cashback Platinum Mastercard | credit | active | [92][s92] |
| Security Bank | Gold Mastercard | credit | unverified | [92][s92] |
| Security Bank | Platinum Mastercard | credit | active | [92][s92] |
| Security Bank | Wave Mastercard | credit | unverified | [92][s92] |
| Security Bank | World Mastercard | credit | active | [92][s92] |
| Tonik | Group Stash | bank | active | [93][s93] |
| Tonik | Solo Stash | bank | active | [93][s93] |
| Tonik | Tonik Account | bank | active | [93][s93] |
| UnionBank | Assumption Alumni Association Visa | credit | unverified | [94][s94] |
| UnionBank | Ateneo Alumni Association Visa | credit | unverified | [94][s94] |
| UnionBank | Burgoo Visa | credit | unverified | [94][s94] |
| UnionBank | Cash Back Titanium Mastercard | credit | active | [94][s94] [95][s95] [96][s96] |
| UnionBank | Cash Back Visa Platinum | credit | active | [97][s97] [95][s95] |
| UnionBank | Cebu Pacific Gold | credit | active | [94][s94] [95][s95] |
| UnionBank | Cebu Pacific Platinum | credit | active | [94][s94] [95][s95] |
| UnionBank | Cebu Parklane International Hotel Visa | credit | unverified | [94][s94] |
| UnionBank | Couples for Christ Foundation for Family and Life Visa | credit | unverified | [94][s94] |
| UnionBank | De La Salle Alumni Visa | credit | unverified | [94][s94] |
| UnionBank | Don Bosco Alumni Association Visa | credit | unverified | [94][s94] |
| UnionBank | Go Rewards Gold Visa | credit | active | [94][s94] [95][s95] |
| UnionBank | Go Rewards Platinum Visa | credit | active | [94][s94] [95][s95] |
| UnionBank | Gold Mastercard | credit | active | [94][s94] [95][s95] |
| UnionBank | Grab Platinum Mastercard | credit | unverified | [95][s95] |
| UnionBank | Home Depot Visa | credit | unverified | [94][s94] |
| UnionBank | Insular Life Visa | credit | unverified | [94][s94] |
| UnionBank | La Salle Greenhills Visa | credit | unverified | [94][s94] |
| UnionBank | Lazada Mastercard | credit | active | [94][s94] [95][s95] |
| UnionBank | Mapfre Insular Visa | credit | unverified | [94][s94] |
| UnionBank | Mercury Drug Visa Gold | credit | active | [94][s94] [95][s95] |
| UnionBank | Miles+ Classic | credit | unverified | [95][s95] |
| UnionBank | Miles+ Platinum Visa | credit | active | [94][s94] [95][s95] |
| UnionBank | Miles+ Visa Signature | credit | active | [98][s98] [95][s95] |
| UnionBank | Miles+ World Mastercard | credit | active | [94][s94] [95][s95] [99][s99] |
| UnionBank | Platinum Mastercard | credit | active | [94][s94] [95][s95] |
| UnionBank | PlayEveryday | credit | active | [94][s94] [95][s95] |
| UnionBank | Reserve Visa Infinite | credit | unverified | [95][s95] |
| UnionBank | Reserve World Elite Mastercard | credit | active | [94][s94] [95][s95] |
| UnionBank | Rewards Platinum Mastercard | credit | active | [94][s94] [95][s95] [100][s100] |
| UnionBank | Rewards Secured Credit Card | credit | active | [94][s94] [95][s95] |
| UnionBank | Rewards Visa Platinum | credit | active | [101][s101] [95][s95] |
| UnionBank | Riviera Golf Club Visa | credit | unverified | [94][s94] |
| UnionBank | S&R Visa Platinum | credit | active | [94][s94] [95][s95] |
| UnionBank | Shell Power Visa Gold | credit | unverified | [95][s95] |
| UnionBank | Shell Power Visa Platinum | credit | active | [94][s94] [95][s95] |
| UnionBank | Southwestern University Alumni Foundation Visa | credit | unverified | [94][s94] |
| UnionBank | Suy Sing Visa | credit | unverified | [94][s94] |
| UnionBank | The North Face Visa | credit | unverified | [94][s94] |
| UnionBank | U Platinum Mastercard | credit | active | [94][s94] [95][s95] |
| UnionBank | U Visa Platinum | credit | unverified | [95][s95] |
| UnionBank | University of the Philippines Alumni Association Visa | credit | unverified | [94][s94] |
| UnionBank | Visa Classic | credit | active | [94][s94] [95][s95] |
| UnionBank | Visa Gold | credit | active | [94][s94] [95][s95] |
| UnionBank | World Wide Fund Visa | credit | unverified | [94][s94] |
| UNO Digital Bank | #UNOready | bank | active | [102][s102] |
| Zed | Zed Credit Card | credit | active | [103][s103] [104][s104] |

[s1]: https://www.atome.ph/atome-card
[s2]: https://online.aub.ph/creditcards/easyandclassic
[s3]: https://online.aub.ph/creditcards/feesAndCharges
[s4]: https://online.aub.ph/creditcards/securedCard
[s5]: https://online.aub.ph/creditcards/goldandplatinum
[s6]: https://www.aub.com.ph/tchm
[s7]: https://online.aub.ph/creditcards/newstarimartcobrand
[s8]: https://www.bankcom.com.ph/personal/cash-installment-card/
[s9]: https://www.bankcom.com.ph/personal/credit-cards/
[s10]: https://www.banko.com.ph/pang-araw-araw/todo-savings?full-site=true
[s11]: https://www.bdo.com.ph/personal/cards/credit-cards/american-express/blue
[s12]: https://www.bdo.com.ph/personal/cards/credit-cards/american-express/cashback
[s13]: https://www.bdo.com.ph/personal/cards/credit-cards/american-express/explorer
[s14]: https://www.bdo.com.ph/personal/cards/credit-cards/american-express/platinum
[s15]: https://www.bdo.com.ph/personal/accounts/savings/peso-savings/atm-savings
[s16]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/bench
[s17]: https://www.aem.bdo.com.ph/content/dam/cbg/marketing-services/channels/cards/pdf-files/FC-CORE.pdf#page=1
[s18]: https://www.bdo.com.ph/personal/cards/credit-cards/diners-club/international
[s19]: https://www.bdo.com.ph/personal/cards/credit-cards/diners-club/premiere
[s20]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/installment-card
[s21]: https://www.bdo.com.ph/personal/cards/credit-cards/jcb/gold
[s22]: https://www.bdo.com.ph/personal/cards/credit-cards/jcb/lucky-cat
[s23]: https://www.bdo.com.ph/personal/cards/credit-cards/jcb/platinum
[s24]: https://www.bdo.com.ph/personal/accounts/savings/peso-savings/junior-savers
[s25]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/gold
[s26]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/platinum
[s27]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/shopmore
[s28]: https://www.bdo.com.ph/personal/cards/credit-cards/mastercard/standard
[s29]: https://www.bdo.com.ph/personal/accounts/savings/peso-savings/passbook-savings
[s30]: https://www.bdo.com.ph/personal/cards/credit-cards/unionpay/diamond
[s31]: https://www.bdo.com.ph/personal/cards/credit-cards/unionpay/gold
[s32]: https://www.bdo.com.ph/personal/cards/credit-cards/visa/classic
[s33]: https://www.bdo.com.ph/personal/cards/credit-cards/visa/gold
[s34]: https://www.bdo.com.ph/personal/cards/credit-cards/visa/platinum
[s35]: https://www.bdo.com.ph/personal/cards/credit-cards/visa/signature
[s36]: https://www.bpi.com.ph/personal/cards/credit-cards
[s37]: https://www.bpi.com.ph/personal/cards/credit-cards/rates-and-fees
[s38]: https://www.bpi.com.ph/personal/cards/credit-cards/amore-visa-classic
[s39]: https://www.bpi.com.ph/about-bpi/news/important-update-robinsons-cashback-card-enhancement-and-transition-plans
[s40]: https://www.bpi.com.ph/personal/rewards-and-promotions/purchase-with-your-bpi-credit-card
[s41]: https://www.bpi.com.ph/personal/bank/savings-accounts
[s42]: https://www.bpi.com.ph/personal/cards/credit-cards/robinsons-cashback-card-visa
[s43]: https://www.chinabank.ph/credit-cards
[s44]: https://www.chinabank.ph/credit-cards-cash-rewards
[s45]: https://www.chinabank.ph/credit-cards-destinations-platinum
[s46]: https://www.chinabank.ph/credit-cards-freedom
[s47]: https://www.cimbbank.com.ph/en/help-and-support/faqs/savings-account/gsave-account/what-is-the-interest-rate-of-the-gsave-account.html
[s48]: https://www.cimbbank.com.ph/content/dam/cimbph/pds/2026-pds/20261221-pds-upsave.pdf#page=1
[s49]: https://support.coins.ph/hc/en-us/articles/360000055721-Why-haven-t-I-received-my-Peso-cash-in-funds
[s50]: https://www.eastwestbanker.com/easyway/credit-card-application
[s51]: https://www.eastwestbanker.com/cards/creditcards/foodpanda-visa-1
[s52]: https://www.eastwestbanker.com/cards/creditcards/platinum-mastercard
[s53]: https://www.eastwestbanker.com/INDEX.PHP/cards/creditcards/priority-visa-infinite
[s54]: https://www.eastwestbanker.com/INDEX.PHP/cards/creditcards/eastwest-puregold-always-panalo-visa
[s55]: https://www.eastwestbanker.com/cards/creditcards/visa-platinum
[s56]: https://www.gcash.com/
[s57]: https://www.gotyme.com.ph/save-and-invest
[s58]: https://www.grab.com/ph/pay/instapay/
[s59]: https://www.hsbc.com.ph/credit-cards/
[s60]: https://www.hsbc.com.ph/content/dam/hsbc/ph/docs/credit-card-fees-and-charges.pdf
[s61]: https://www.hsbc.com.ph/credit-cards/products/liveplus/
[s62]: https://www.hsbc.com.ph/credit-cards/products/
[s63]: https://www.hsbc.com.ph/credit-cards/products/premier-travel/
[s64]: https://landbank.com/personal-landbank-credit-cards
[s65]: https://www.landbank.com/storage/uploads/files/library/credit-card-application-form-with-terms-and-conditions/credit-card-application-form-with-terms-and-conditions-2026-01-06-4cce4678.pdf#page=5
[s66]: https://www.maribank.ph/product/mari-credit-card
[s67]: https://www.maribank.ph/fees-rates
[s68]: https://www.maya.ph/
[s69]: https://www.mayabank.ph/creditcard/
[s70]: https://www.mayabank.ph/creditcard/landers/
[s71]: https://support.mayabank.ph/s/article/Do-I-have-to-pay-for-lounge-access
[s72]: https://www.mayabank.ph/creditcard/mayablack/
[s73]: https://www.mayabank.ph/savings/
[s74]: https://www.maybank.com.ph/en/personal/cards/credit-cards.page
[s75]: https://www.maybank.com.ph/en/personal/cards/credit-cards/fees-charges.html
[s76]: https://www.metrobank.com.ph/personal/cards/credit-cards/cashback
[s77]: https://www.metrobank.com.ph/personal/cards/credit-cards/supplementary
[s78]: https://www.metrobank.com.ph/cards/credit-cards/services/cashback-calculator
[s79]: https://www.metrobank.com.ph/personal/cards/credit-cards
[s80]: https://www.metrobank.com.ph/articles/credit-card-rates-and-fees
[s81]: https://www.metrobank.com.ph/personal/cards/credit-cards/mfree
[s82]: https://www.metrobank.com.ph/personal/cards/credit-cards/titanium
[s83]: https://m.ownbank.com.ph/basic/help-center/detail/314
[s84]: https://help.palawanpay.com/hc/en-us/articles/13238195828623-PalaSave-Account-Limits-and-Interest-Rate
[s85]: https://help.palawanpay.com/hc/en-us/articles/4407586403215-PalawanPay-Customer-Care-Channels
[s86]: https://www.pnb.com.ph/storage/asset-libraries/lO03OLDD2xAIDJESnf0akcX7anB9fJwp1HYfxAkX.pdf#page=1
[s87]: https://rcbccredit.com/credit-cards
[s88]: https://rcbccredit.com/card-fees-and-charges
[s89]: https://diskartech.ph/savings-3/
[s90]: https://rcbccredit.com/credit-cards/gold-and-classic-cards/flex-visa
[s91]: https://rcbccredit.com/advisories/february-2024-discontinuance-of-selected-co-brand-cards-57
[s92]: https://www.securitybank.com/personal/credit-cards/
[s93]: https://tonikbank.com/deposit-interest-rates
[s94]: https://www.unionbankph.com/cards/credit-card
[s95]: https://www.unionbankph.com/cards-fees
[s96]: https://www.unionbankph.com/cashback-mc
[s97]: https://www.unionbankph.com/cashback
[s98]: https://www.unionbankph.com/cards/credit-card/card-comparisons?id=3919
[s99]: https://www.unionbankph.com/milesplus-mc
[s100]: https://www.unionbankph.com/rewards-mc
[s101]: https://www.unionbankph.com/rewards
[s102]: https://www.uno.bank/savings-account/
[s103]: https://zed.co/
[s104]: https://zed.co/support/about-zed/question/how-can-i-apply-for-the-zed-credit-card
