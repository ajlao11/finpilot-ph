import { providerAsset } from "../ui/provider-assets";
import { ProductImage } from "../ui/product-image";
import { useState } from "react";
import { Linking, Modal, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { stale, category, type Listing, type Product } from "../domain/marketplace";
import { money, localDate, percentInput } from "../domain/money";
import { Button, Copy, Heading, Label, Panel, Row } from "../ui/components";
import { useTheme } from "../ui/theme";

const amount = (n?:number|null) => n == null ? undefined : money(n);
const percent = (n?:number|null) => n == null ? undefined : percentInput(n)+"%";
export function primaryTerm(p:Product) {
  if (p.type === "wallet") return "Payment wallet";
  if (p.type === "bank") return p.baseRate == null ? "Base rate unverified" : percent(p.baseRate)+" p.a. base";
  if (p.annualFee == null) return p.fees?.match(/month/i) ? "Monthly billing" : "PHP annual fee unverified";
  return p.annualFee === 0 ? "No annual fee" : money(p.annualFee)+" / year";
}

export function Verification({product:p}:{product:Product}) {
  const t = useTheme();
  const current = p.status === "active" && !stale(p,localDate());
  return <Copy color={current ? t.positive : t.warn}>
    {p.status ?? "unverified"} · {p.verified ? "Listing verified "+p.verified : "Availability unverified"}
    {!p.verified && p.checked ? " · Checked "+p.checked : ""}
    {p.verified && stale(p,localDate()) ? " · Stale — check issuer" : ""}
  </Copy>;
}

function facts(p:Product) {
  const expired = p.promoEnd && p.promoEnd < localDate();
  return {
    Category: category(p),
    ...(p.type === "credit" ? {
      Network:p.network, Tier:p.tier, "Principal annual fee":amount(p.annualFee),
      "First supplementary annual fee":amount(p.supplementaryFee),
      "Fee waivers":p.waiver, "Minimum annual income":amount(p.minimumIncome),
      "Earning rewards":p.rewards, Redemption:p.redemption, Cashback:p.cashback,
      "Airport lounges":p.lounge, Travel:p.travel, "Travel insurance":p.insurance,
      "Foreign transaction fee":percent(p.foreignFeeBps), Installments:p.installments,
      Dining:p.dining, Shopping:p.shopping,
    } : {
      "Base annual rate":percent(p.baseRate), "Minimum qualifying balance":amount(p.minimumBalance), "Balance limit for stated rate":amount(p.balanceLimit),
      "Interest crediting":p.crediting, "Deposit insurance":p.depositInsurance,
    }),
    Fees:p.fees, Eligibility:p.eligibility, Conditions:p.conditions,
    Advantages:p.advantages, Drawbacks:p.disadvantages,
    "Temporary promotion":expired ? "Expired "+p.promoEnd : p.promotion,
    "Promotional annual rate":expired ? undefined : percent(p.promoRate),
    "Promotion ends":p.promoEnd
  } as Record<string,string|null|undefined>;
}

function Sources({product:p}:{product:Product}) {
  const [error,setError] = useState(false);
  const logo = providerAsset(p.imageUrl);
  const links = [
    ["CC BY 4.0 license",logo?.cc ? "https://creativecommons.org/licenses/by/4.0/" : null],
    ["Artwork source",p.imageSource],["Issuer information",p.source],["Rates and terms",p.termsSource],
    ["Benefit details",p.benefitSource],["Application information",p.status==="active" ? p.applicationUrl : null]
  ];
  return <View style={{gap:8}}>
    <Label>{p.provider} · {p.name}</Label>
    {logo && <Copy>Logo by {logo.credit} via Wikimedia Commons. Converted to PNG for identification. No endorsement implied.</Copy>}
    {links.map(([title,url]) => url && title && /^https:\/\//i.test(url) ?
      <Button key={title} title={title} variant="secondary" onPress={()=>{
        setError(false);
        Linking.openURL(url).catch(()=>setError(true));
      }}/> : null)}
    {p.status==="active" && !p.applicationUrl && <Copy>Direct application link unverified.</Copy>}
    {error && <Copy>Unable to open this source.</Copy>}
  </View>;
}

export default function ProductDetails({rows,close}:{rows:Listing[];close:()=>void}) {
  const t = useTheme();
  const columns = rows.map(r=>facts(r.details));
  const fields = [...new Set(columns.flatMap(c=>Object.keys(c)))];
  return <Modal visible animationType="none" onRequestClose={close}>
    <SafeAreaView style={{flex:1,backgroundColor:t.panel}}>
      <View style={{width:"100%",maxWidth:980,alignSelf:"center",flex:1,padding:14,gap:12}}>
        <Row>
          <Heading>{rows.length>1?"Product comparison":"Product details"}</Heading>
          <Button title="Close" variant="secondary" onPress={close}/>
        </Row>
        <ScrollView contentContainerStyle={{gap:14,paddingBottom:36}}>
          <View style={{flexDirection:"row",gap:12}}>
            {rows.map(({id,details:p})=><View key={id} style={{flex:1,gap:6}}>
              <ProductImage product={p}/>
              <Label>{p.provider}</Label><Heading>{p.name}</Heading>
              <Verification product={p}/><Copy>{primaryTerm(p)}</Copy>
            </View>)}
          </View>
          <Copy>Verification covers the listing. Missing terms are unverified, never assumed free. Approval and promotions depend on issuer rules.</Copy>
          <Panel>
            {fields.map(field=><View key={field} style={{gap:5,borderBottomWidth:1,borderColor:t.border,paddingBottom:10}}>
              <Label>{field}</Label>
              <View style={{flexDirection:"row",gap:12}}>
                {columns.map((c,i)=><View key={rows[i].id} style={{flex:1}}>
                  <Copy color={c[field]?t.text:t.muted}>{c[field]||"Unverified"}</Copy>
                </View>)}
              </View>
            </View>)}
          </Panel>
          {rows.map(row=><Sources key={row.id} product={row.details}/>)}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}
