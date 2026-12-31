import { useState } from "react";
import { Image, Text, View } from "react-native";
import type { Product } from "../domain/marketplace";
import { useTheme } from "./theme";
import { providerAsset } from "./provider-assets";
import { brand, palette, radius, typeSize } from "./tokens";

export function ProductImage({product}:{product:Product}) {
  const t = useTheme();
  const {imageUrl, imageAlt, imageSource} = product;
  const asset = providerAsset(imageUrl);
  const valid = imageUrl?.startsWith("https://") && imageSource?.startsWith("https://") && imageAlt?.trim();
  return <View testID="product-frame" style={{width:"100%",maxWidth:260,aspectRatio:1.586,
    alignSelf:"center",alignItems:"center",justifyContent:"center",backgroundColor:asset ? (asset.dark ? palette.navy : palette.white) : t.subtle,borderRadius:radius.small}}>
    <Artwork key={imageUrl} uri={valid ? imageUrl ?? undefined : undefined} alt={imageAlt ?? ""} logo={product.type!=="credit"}/>
  </View>;
}

function Artwork({uri,alt,logo}:{uri?:string;alt:string;logo:boolean}) {
  const t = useTheme();
  const [state,setState] = useState<"loading"|"ready"|"failed">("loading");
  return <>
    {state!=="ready" && <Text testID="product-placeholder" accessibilityLabel="PUNDO product placeholder"
      adjustsFontSizeToFit numberOfLines={1} style={{...t.font.display,fontSize:typeSize.heading,
        letterSpacing:1.5,color:t.muted}}>{brand.name}</Text>}
    {uri && state!=="failed" && <Image accessible accessibilityLabel={alt}
      testID={state==="ready"?"artwork-ready":"artwork-loading"} source={providerAsset(uri)?.file ?? {uri}} resizeMode="contain" onLoad={()=>setState("ready")} onError={()=>setState("failed")}
      style={{position:"absolute",width:logo?"74%":"100%",height:logo?"64%":"100%",
        opacity:state==="ready"?1:0}}/>}
  </>;
}
