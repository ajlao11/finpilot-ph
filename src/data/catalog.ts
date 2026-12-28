/** Curated source snapshots, not a live feed. Verify official terms before applying. */
export type CardProduct = {
  id: string;
  name: string;
  bank: string;
  category: "Rewards" | "Cashback" | "No annual fee";
  headline: string;
  pros: string[];
  cons: string[];
  url: string;
  checked: string;
};
export type SavingsProduct = {
  id: string;
  name: string;
  bank: string;
  kind: "Savings" | "Goal savings";
  rate: number | null;
  headline: string;
  conditions: string;
  url: string;
  checked: string;
};
const checked = "2026-12-28";
export const cardProducts: CardProduct[] = [
  {
    id: "ub",
    name: "Rewards Platinum Mastercard",
    bank: "UnionBank",
    category: "Rewards",
    headline: "3× points on eligible shopping and dining",
    pros: [
      "₱30 eligible spend per regular point",
      "Cash credit and merchandise redemption",
      "Virtual card",
    ],
    cons: [
      "Points need redemption; value differs by reward",
      "Confirm annual fee or your individual waiver",
    ],
    url: "https://www.unionbankph.com/rewards-mc",
    checked,
  },
  {
    id: "rcbc",
    name: "Flex Visa",
    bank: "RCBC",
    category: "Rewards",
    headline: "2× points on two selected categories",
    pros: [
      "Choose dining, clothing, travel or transportation",
      "Rewards redemption and installment options",
    ],
    cons: [
      "Only selected categories earn accelerated points",
      "Confirm conversion charges and annual fee",
    ],
    url: "https://rcbccredit.com/credit-cards/gold-and-classic-cards/flex-visa",
    checked,
  },
  {
    id: "ew",
    name: "Visa Platinum",
    bank: "EastWest",
    category: "Cashback",
    headline: "8.88% on qualifying categories",
    pros: [
      "Eligible dining, fuel, hotels, utilities and department stores",
      "Direct cash rewards",
    ],
    cons: [
      "Caps, exclusions and straight-charge rules apply",
      "Compare the annual fee to realistic savings",
    ],
    url: "https://www.eastwestbanker.com/cards/creditcards/visa-platinum",
    checked,
  },
  {
    id: "bpi",
    name: "Amore Cashback",
    bank: "BPI",
    category: "Cashback",
    headline: "4% supermarkets",
    pros: [
      "1% qualifying drugstore and utility purchases",
      "0.3% other eligible local purchases",
    ],
    cons: [
      "Cashback earned in eligible ₱1,000 local spending increments",
      "Check annual fee and cashback caps",
    ],
    url: "https://www.bpi.com.ph/personal/cards/credit-cards/amore-visa-classic",
    checked,
  },
  {
    id: "mb",
    name: "M Free Mastercard",
    bank: "Metrobank",
    category: "No annual fee",
    headline: "No annual fee for life",
    pros: [
      "No annual membership charge",
      "Select merchant installment and promotion access",
    ],
    cons: [
      "Prioritizes low maintenance over specialized cashback",
      "Loan or installment conversion may involve fees",
    ],
    url: "https://www.metrobank.com.ph/personal/cards/credit-cards/mfree",
    checked,
  },
];
export const savingsProducts: SavingsProduct[] = [
  {
    id: "maya",
    name: "Maya Savings",
    bank: "Maya Bank",
    kind: "Savings",
    rate: 3,
    headline: "3% p.a. base",
    conditions:
      "Bonus rates are conditional, balance-capped and may change. Savings is separate from Maya Wallet.",
    url: "https://www.mayabank.ph/savings/",
    checked,
  },
  {
    id: "mari",
    name: "MariBank Savings",
    bank: "MariBank",
    kind: "Savings",
    rate: 3.25,
    headline: "3.25% p.a. on first ₱1M",
    conditions:
      "Bank currently lists 3.75% p.a. for balance above ₱1M. Fees and rates may change.",
    url: "https://www.maribank.ph/fees-rates",
    checked,
  },
  {
    id: "own",
    name: "Own It",
    bank: "OwnBank",
    kind: "Savings",
    rate: 3.8,
    headline: "3.8% p.a. from published notice",
    conditions:
      "Rate notice effective Aug 27, 2025; check whether there is a newer rate before depositing.",
    url: "https://m.ownbank.com.ph/basic/help-center/detail/314",
    checked,
  },
  {
    id: "go",
    name: "GoalSave",
    bank: "GoTyme Bank",
    kind: "Goal savings",
    rate: null,
    headline: "Check latest in app",
    conditions:
      "Goal-based savings buckets. Current annual rate not verified in the source snapshot.",
    url: "https://www.gotyme.com.ph/save-and-invest",
    checked,
  },
];
