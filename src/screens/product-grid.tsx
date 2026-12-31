import { useState, type ReactNode } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { category, type Listing } from "../domain/marketplace";
import { Button, Copy, Heading, Label, Panel } from "../ui/components";
import { ProductImage } from "../ui/product-image";
import { useTheme } from "../ui/theme";
import { spacing, typeSize } from "../ui/tokens";
import { primaryTerm, Verification } from "./product-details";

type GridProps = {
  rows: Listing[];
  compare: string[];
  favorites: string[];
  open: (row:Listing)=>void;
  toggleCompare: (id:string)=>void;
  toggleFavorite: (id:string)=>void;
  estimate: (row:Listing)=>ReactNode;
};

export function ProductGrid(props:GridProps) {
  const [width,setWidth] = useState(0);
  const {fontScale} = useWindowDimensions();
  const gap = spacing.lg;
  const columns = Math.max(1,Math.min(4,Math.floor((width+gap)/(266*Math.max(1,fontScale)+gap))));
  const cardWidth = Math.floor((width-(columns-1)*gap)/columns);
  return <View testID="product-grid" onLayout={e=>setWidth(Math.floor(e.nativeEvent.layout.width))}
    style={{flexDirection:"row",flexWrap:"wrap",gap}}>
    {cardWidth>0 && <PageCards key={[width,fontScale,...props.rows.map(r=>r.id)].join(":")}
      {...props} cardWidth={cardWidth} stack={cardWidth<270*Math.max(1,fontScale)}/>}
  </View>;
}

type Section = "identity"|"terms"|"summary"|"actions";
type Sizes = Record<Section,number>;

// Measure natural content inside each spacer so wrapped text can raise the
// minimum for every row without feeding the stretched height back into layout.
function PageCards(props:GridProps & {cardWidth:number; stack:boolean}) {
  const [sizes,setSizes] = useState<Sizes>({identity:0,terms:0,summary:0,actions:0});
  function section(name:Section,content:ReactNode) {
    return <View style={{minHeight:sizes[name],justifyContent:name==="actions"?"flex-end":"flex-start"}}>
      <View style={{gap:spacing.sm}} onLayout={e=>{
        const height=Math.ceil(e.nativeEvent.layout.height);
        setSizes(old=>height>old[name]?{...old,[name]:height}:old);
      }}>{content}</View>
    </View>;
  }
  return <>{props.rows.map(row=><ProductCard key={row.id} {...props} row={row} section={section}/>)}</>;
}

function ProductCard({row,cardWidth,stack,section,open,toggleCompare,toggleFavorite,compare,favorites,estimate}:
  Omit<GridProps,"rows"> & {row:Listing;cardWidth:number;stack:boolean;section:(name:Section,content:ReactNode)=>ReactNode}) {
  const t = useTheme();
  const {id,details:p} = row;
  const chosen = compare.includes(id);
  const saved = favorites.includes(id);
  const summary = p.status!=="active" ? p.conditions : p.cashback || p.rewards || p.waiver || p.fees || p.conditions;
  return <View testID={"listing-"+id} style={{width:cardWidth}}>
    <Panel>
      <ProductImage product={p}/>
      {section("identity",<>
        <Label>{p.provider} / {category(p)}</Label>
        <Text accessibilityRole="header" accessibilityLabel={p.name} numberOfLines={2}
          style={{...t.font.bold,fontSize:typeSize.heading,color:t.text}}>{p.name}</Text>
      </>)}
      {section("terms",<View testID="product-term"><Heading>{primaryTerm(p)}</Heading></View>)}
      {section("summary",<>
        <Verification product={p}/>
        <Copy>{summary}</Copy>
        {estimate(row)}
      </>)}
      {section("actions",<>
        <Button title="Details" onPress={()=>open(row)}/>
        <View style={{flexDirection:stack?"column":"row",gap:spacing.sm}}>
          <View style={{flex:stack?undefined:1}}>
            <Button title={chosen?"Remove":"Compare"} variant="secondary" disabled={!chosen&&compare.length>=2}
              onPress={()=>toggleCompare(id)}/>
          </View>
          <View style={{flex:stack?undefined:1}}>
            <Button title={saved?"Unfavorite":"Favorite"} variant="secondary" onPress={()=>toggleFavorite(id)}/>
          </View>
        </View>
      </>)}
    </Panel>
  </View>;
}
