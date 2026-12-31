export const brand = { name: "PUNDO", tagline: "Grow at your own pace" };
export const palette = {
  teal: "#0B7285", turquoise: "#2EC4B6", mint: "#A7F3D0",
  ice: "#E6FFFA", navy: "#0B1320", white: "#FFFFFF", slate: "#142334",
};
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, page: 28 };
export const radius = { small: 8, control: 8, panel: 12 };
export const typeSize = { caption: 12, label: 13, body: 14, control: 15, input: 16, heading: 16, value: 22, title: 23 };
const p = palette;

export const light = {
  dark: false, primary: p.teal, onPrimary: p.white, accent: p.turquoise, highlight: p.mint,
  bg: "#F5F9FC", panel: p.white, subtle: "#F2F6F9", text: p.navy, muted: "#435B68",
  border: "#DBE4EB", input: p.white, outline: "#67828B", focus: "#07596B",
  hover: "#096477", pressed: "#064E61", softHover: p.ice, softPressed: p.mint,
  disabled: "#DFEBED", disabledText: "#526572",
  nav: p.white, navText: "#405568", navHover: "#F1F6F9", navPressed: "#D8F8F2",
  navSelected: p.ice, navSelectedText: "#06596A", navFocus: p.teal,
  positive: "#096746", warn: "#874308", danger: "#AA2D40", alert: "#FFF1F3",
  chart: { track: "#D9E9EA", fill: p.teal, income: "#097355", spending: "#865319" },
  events: {
    bill: p.teal, cutoff: "#8F541A", payment: "#7143A4", income: "#097355",
    subscription: "#A13468", fee: "#9B3E26", saving: "#225CA2", custom: "#576174",
  } as Record<string,string>,
};
export const dark: typeof light = {
  dark: true, primary: p.turquoise, onPrimary: p.navy, accent: p.teal, highlight: p.mint,
  bg: p.navy, panel: p.slate, subtle: "#1C3245", text: p.ice, muted: "#B4CBD4",
  border: "#2E465B", input: "#0F1D2C", outline: "#7896AA", focus: p.mint,
  hover: "#54DACE", pressed: "#23AD9F", softHover: "#224052", softPressed: "#285061",
  disabled: "#263A4B", disabledText: "#AEC3CB",
  nav: p.slate, navText: p.ice, navHover: "#203D52", navPressed: "#274D5F",
  navSelected: "#193B49", navSelectedText: p.mint, navFocus: p.mint,
  positive: p.mint, warn: "#FFD093", danger: "#FFABBA", alert: "#3D2231",
  chart: { track: "#2C4356", fill: p.turquoise, income: p.mint, spending: "#FFD093" },
  events: {
    bill: p.turquoise, cutoff: "#FFD093", payment: "#C3ABFF", income: p.mint,
    subscription: "#FFADD3", fee: "#FFAD93", saving: "#94C6FF", custom: "#BDCCDC",
  },
};
export function resolveTheme(preference: "light"|"dark"|"system", system?: string | null) {
  return (preference === "system" ? system : preference) === "dark" ? dark : light;
}
