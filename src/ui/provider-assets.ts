import type { ImageSourcePropType } from "react-native";

// Only exact catalog URLs resolve to bundled assets. Administrator replacements
// continue to use their own URLs without waiting for a client release.
const assets: Record<string,{file:ImageSourcePropType;credit:string;cc:boolean;dark:boolean}> = {
  "https://upload.wikimedia.org/wikipedia/commons/4/49/BDO_Unibank_%28logo%29.svg": {
    file:require("../../assets/providers/bdo.png"),
    credit:"Banco de Oro", cc:false, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/1/1a/Official_BPI_Logo.svg": {
    file:require("../../assets/providers/bpi.png"),
    credit:"Bank of the Philippine Islands", cc:true, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/e/e6/Maya_logo.svg": {
    file:require("../../assets/providers/maya.png"),
    credit:"Maya Bank, Inc. and PayMaya Philippines, Inc.", cc:true, dark:true,
  },
  "https://upload.wikimedia.org/wikipedia/commons/5/52/GCash_logo.svg": {
    file:require("../../assets/providers/gcash.png"),
    credit:"Moonrivers", cc:false, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/d/d5/GoTyme_Bank_logo.svg": {
    file:require("../../assets/providers/gotyme-bank.png"),
    credit:"GoTyme Bank", cc:false, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/f/ff/RCBC_logo.svg": {
    file:require("../../assets/providers/rcbc.png"),
    credit:"RCBC", cc:false, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/f/f6/Grab_Logo.svg": {
    file:require("../../assets/providers/grab.png"),
    credit:"Grab Holdings Inc.", cc:false, dark:false,
  },
  "https://upload.wikimedia.org/wikipedia/commons/9/9b/Asia_United_Bank_logo.svg": {
    file:require("../../assets/providers/aub.png"),
    credit:"Asia United Bank", cc:false, dark:false,
  },
};

export function providerAsset(url?:string|null) {
  return url && Object.hasOwn(assets,url) ? assets[url] : undefined;
}
