import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { images } from "./images";
import { printHtml } from "./print";

export async function openManual() {
  if (Platform.OS==="web") {
    const sources=Object.fromEntries(Object.entries(images).map(([id,file])=>
      [id,new URL(Asset.fromModule(file).uri,window.location.href).href]));
    const url=URL.createObjectURL(new Blob([printHtml(sources,true)],{type:"text/html"}));
    const tab=window.open(url,"_blank");
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    if (!tab) throw Error("Popup blocked");
    tab.opener=null;
    return;
  }
  const {File}=await import("expo-file-system");
  const {printAsync}=await import("expo-print");
  const sources:Record<string,string>={};
  for (const [id,file] of Object.entries(images)) {
    const asset=await Asset.fromModule(file).downloadAsync();
    if (asset.localUri) sources[id]="data:image/jpeg;base64,"+await new File(asset.localUri).base64();
  }
  await printAsync({html:printHtml(sources)});
}
