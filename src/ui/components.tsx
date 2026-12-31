import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable, ActivityIndicator,
  useWindowDimensions,
  type TextInputProps,
} from "react-native";
import { brand, radius, spacing, typeSize } from "./tokens";
import { useTheme } from "./theme";
export function Label({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text style={{ ...t.font.medium, fontSize: typeSize.label, color: t.muted }}>
      {children}
    </Text>
  );
}
export function Copy({
  children,
  color,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  const t = useTheme();
  return (
    <Text style={{ ...t.font.body, color: color ?? t.muted, fontSize: typeSize.body, lineHeight: 21 }}>
      {children}
    </Text>
  );
}
export function Heading({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{ color: t.text, fontSize: typeSize.heading, ...t.font.bold }}
    >
      {children}
    </Text>
  );
}
export function Value({
  children,
  color,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  const t = useTheme();
  return (
    <Text
      style={{
        color: color ?? t.text,
        fontSize: typeSize.value,
        ...t.font.bold,
        fontVariant: ["tabular-nums"],
      }}
    >
      {children}
    </Text>
  );
}
export function Panel({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.panel,
        borderColor: t.border,
        borderWidth: 1,
        borderRadius: radius.panel,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      {children}
    </View>
  );
}
export function Page({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <Text
          accessibilityRole="header"
          style={{ fontSize: typeSize.title, ...t.font.display, letterSpacing: -0.45, color: t.text }}
        >
          {title}
        </Text>
        <Copy>{subtitle}</Copy>
        {action && <View style={{ alignSelf: "flex-start" }}>{action}</View>}
      </View>
      {children}
    </View>
  );
}
export function Grid({
  children,
  min = 250,
}: {
  children: React.ReactNode;
  min?: number;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 760 || (min < 200 && width >= min * 2 + 44);
  return (
    <View
      style={{
        flexDirection: wide ? "row" : "column",
        flexWrap: "wrap",
        gap: 12,
      }}
    >
      {React.Children.map(children, (child, i) =>
        child ? (
          <View
            key={i}
            style={
              wide
                ? {
                    flexGrow: 1,
                    flexBasis: min,
                    minWidth: Math.min(min, width - 80),
                  }
                : { width: "100%" }
            }
          >
            {child}
          </View>
        ) : null,
      )}
    </View>
  );
}
export function Row({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}
type ControlProps = Omit<React.ComponentProps<typeof Pressable>, "style"> & {
  tone?: "primary" | "secondary" | "danger" | "link" | "nav" | "date";
  selected?: boolean;
  style?: import("react-native").ViewStyle;
};

export function Control({tone="secondary",selected=false,style,disabled,...props}:ControlProps) {
  const t = useTheme();
  const [hover, setHover] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const nav = tone==="nav";
  const solid = tone==="primary" || (selected && !nav);
  const base = nav ? selected ? t.navSelected : t.nav :
    solid ? t.primary : t.panel;
  const edge = tone==="danger" ? t.danger : tone==="secondary" && !selected ? t.outline : base;
  return <Pressable {...props} disabled={disabled}
    onHoverIn={()=>setHover(true)} onHoverOut={()=>setHover(false)}
    onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}
    style={({pressed})=>({
      maxWidth:"100%", minHeight:44, alignItems:"center", justifyContent:"center",
      borderRadius:radius.control, borderWidth:1, ...style,
      backgroundColor:disabled ? t.disabled :
        pressed ? solid ? t.pressed : nav ? t.navPressed : t.softPressed :
        hover ? solid ? t.hover : nav ? t.navHover : t.softHover : base,
      borderColor:disabled ? t.disabled : edge,
      ...(nav && selected ? {borderLeftWidth:3,borderLeftColor:t.primary}:{}),
      outlineWidth:focus ? 2 : 0, outlineOffset:2,
      outlineColor:nav ? t.navFocus : t.focus,
    })}/>;
}

export function Wordmark({navigation=false,compact=false}:{navigation?:boolean;compact?:boolean}) {
  const t = useTheme();
  return <View style={{gap:spacing.xs}}>
    <Text style={{...t.font.display,fontSize:compact?18:22,letterSpacing:1.3,
      color:navigation&&t.dark?t.highlight:t.primary}}>{brand.name}</Text>
    {!compact && <Text style={{...t.font.medium,fontSize:typeSize.caption,
      color:t.muted}}>{brand.tagline}</Text>}
  </View>;
}

export function Loading() {
  const t = useTheme();
  return <View style={{flex:1,alignItems:"center",justifyContent:"center",gap:spacing.lg,backgroundColor:t.bg}}>
    <Wordmark/>
    <ActivityIndicator accessibilityLabel="Loading" color={t.primary}/>
  </View>;
}

export function Button({title,onPress,variant="primary",disabled=false}:{
  title:string; onPress:()=>void; variant?:"primary"|"secondary"|"danger"|"link"; disabled?:boolean;
}) {
  const t = useTheme();
  const ink = disabled?t.disabledText:variant==="primary"?t.onPrimary:
    variant==="danger"?t.danger:variant==="link"?t.primary:t.text;
  return <Control tone={variant} accessibilityRole="button" accessibilityState={{disabled}}
    disabled={disabled} onPress={onPress} style={{paddingHorizontal:spacing.md,paddingVertical:10}}>
    <Text style={{...t.font.bold,color:ink,fontSize:typeSize.control,textAlign:"center"}}>{title}</Text>
  </Control>;
}

export function Field({label,...props}: TextInputProps & { label:string }) {
  const t = useTheme();
  const [focused,setFocused] = React.useState(false);
  return <View style={{gap:6}}>
    <Label>{label}</Label>
    <TextInput accessibilityLabel={label} placeholderTextColor={t.muted}
      keyboardAppearance={t.dark?"dark":"light"} selectionColor={t.primary}
      {...props}
      onFocus={e=>{setFocused(true);props.onFocus?.(e);}}
      onBlur={e=>{setFocused(false);props.onBlur?.(e);}}
      style={[{
        ...t.font.body, borderColor:focused?t.focus:t.outline, borderWidth:1,
        outlineWidth:focused?2:0,outlineColor:t.focus,outlineOffset:1,
        borderRadius:radius.control,backgroundColor:props.editable===false?t.disabled:t.input,
        minHeight:48,paddingHorizontal:spacing.md,paddingVertical:10,
        color:props.editable===false?t.disabledText:t.text,fontSize:typeSize.input,
      },props.style]}/>
  </View>;
}

export function Choices<T extends string>({values,value,onChange}:{
  values:readonly T[]; value:T; onChange:(v:T)=>void;
}) {
  const t = useTheme();
  return <View style={{flexDirection:"row",flexWrap:"wrap",gap:spacing.sm}}>
    {values.map(v=><Control key={v} selected={value===v} accessibilityRole="button"
      accessibilityState={{selected:value===v}} onPress={()=>onChange(v)}
      style={{paddingHorizontal:spacing.md,paddingVertical:9}}>
      <Text style={{...t.font.medium,color:value===v?t.onPrimary:t.text,
        fontSize:typeSize.label,textTransform:"capitalize",
        textDecorationLine:value===v?"underline":"none"}}>{v}</Text>
    </Control>)}
  </View>;
}
export function Progress({ value, color }: { value: number; color?: string }) {
  const t = useTheme();
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(bounded) }}
      style={{
        height: 7,
        backgroundColor: t.chart.track,
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: "100%",
          width: `${bounded}%`,
          backgroundColor: color ?? t.chart.fill,
          borderRadius: 8,
        }}
      />
    </View>
  );
}
export function ErrorText({ error }: { error: string }) {
  const t = useTheme();
  return error ? <View accessibilityRole="alert" style={{backgroundColor:t.alert,
    borderLeftWidth:3,borderLeftColor:t.danger,padding:spacing.md,borderRadius:radius.small}}>
    <Copy color={t.danger}>{error}</Copy></View> : null;
}
export function Empty({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Panel>
      <Heading>{title}</Heading>
      <Copy>{description}</Copy>
    </Panel>
  );
}
export function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const size =
    width < 480 ? Math.max(14, Math.min(19, 200 / value.length)) : typeSize.value;
  return (
    <Panel>
      <Label>{label}</Label>
      <Text
        style={{
          color: t.text,
          fontSize: size,
          letterSpacing: -0.4,
          ...t.font.bold,
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      {detail && <Copy>{detail}</Copy>}
    </Panel>
  );
}

/** First column is a row label. Numeric columns use right-aligned tabular figures. */
export function DataTable({headers,rows}:{headers:string[];rows:string[][]}) {
  const t = useTheme();
  const renderRow = (cells:string[], index:number) => (
    <View key={index} style={{
      backgroundColor:index<0?t.subtle:t.panel,flexDirection:"row",gap:spacing.sm,
      padding:spacing.md,borderTopWidth:index<0?0:1,borderTopColor:t.border,
    }}>
      {cells.map((cell,i)=><Text key={i} style={{
        flex:1,minWidth:0,...(index<0?t.font.medium:t.font.body),fontVariant:["tabular-nums"],
        color:index<0?t.muted:t.text,textAlign:i?"right":"left",fontSize:typeSize.label,
      }}>{cell}</Text>)}
    </View>
  );
  return <View style={{borderWidth:1,borderColor:t.border,borderRadius:radius.small,overflow:"hidden"}}>
    {renderRow(headers,-1)}
    {rows.map(renderRow)}
  </View>;
}
