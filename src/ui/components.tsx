import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  useWindowDimensions,
  type TextInputProps,
} from "react-native";
import { useTheme } from "./theme";
export function Label({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text style={{ fontSize: 13, fontWeight: "600", color: t.muted }}>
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
    <Text style={{ color: color ?? t.muted, fontSize: 14, lineHeight: 21 }}>
      {children}
    </Text>
  );
}
export function Heading({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{ color: t.text, fontSize: 20, fontWeight: "700" }}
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
        fontSize: 26,
        fontWeight: "700",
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
        borderRadius: 18,
        padding: 18,
        gap: 12,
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
    <View style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <Text
          accessibilityRole="header"
          style={{ fontSize: 30, fontWeight: "800", color: t.text }}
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
export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: variant === "primary" ? t.accent : t.subtle,
        borderColor: variant === "danger" ? t.danger : t.border,
        borderWidth: variant === "primary" ? 0 : 1,
        borderRadius: 11,
        minHeight: 44,
        paddingHorizontal: 14,
        paddingVertical: 11,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          fontWeight: "700",
          color:
            variant === "primary"
              ? t.accentInk
              : variant === "danger"
                ? t.danger
                : t.text,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        {...props}
        style={[
          {
            borderColor: t.border,
            borderWidth: 1,
            borderRadius: 10,
            backgroundColor: t.bg,
            minHeight: 45,
            paddingHorizontal: 12,
            paddingVertical: 10,
            color: t.text,
            fontSize: 15,
          },
          props.style,
        ]}
      />
    </View>
  );
}
export function Choices<T extends string>({
  values,
  value,
  onChange,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
      {values.map((v) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: value === v }}
          onPress={() => onChange(v)}
          style={{
            backgroundColor: v === value ? t.accent : t.subtle,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          <Text
            style={{
              color: v === value ? t.accentInk : t.text,
              fontSize: 13,
              fontWeight: "600",
              textTransform: "capitalize",
            }}
          >
            {v}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Progress({ value, color }: { value: number; color?: string }) {
  const t = useTheme();
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(bounded) }}
      style={{
        height: 9,
        backgroundColor: t.subtle,
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: "100%",
          width: `${bounded}%`,
          backgroundColor: color ?? t.accent,
          borderRadius: 8,
        }}
      />
    </View>
  );
}
export function ErrorText({ error }: { error: string }) {
  const t = useTheme();
  return error ? <Copy color={t.danger}>{error}</Copy> : null;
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
    width < 480 ? Math.max(14, Math.min(21, 220 / value.length)) : 26;
  return (
    <Panel>
      <Label>{label}</Label>
      <Text
        style={{
          color: t.text,
          fontSize: size,
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      {detail && <Copy>{detail}</Copy>}
    </Panel>
  );
}
