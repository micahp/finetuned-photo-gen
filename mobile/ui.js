import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { api } from "./api";

export const accent = "#cab4ff",
  ink = "#151120",
  gray = "#aaa6b8";
export const s = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: { fontWeight: "700", fontSize: 26, letterSpacing: -0.9 },
  panel: { padding: 17, gap: 12, borderRadius: 23, backgroundColor: "#211f2a" },
  field: {
    backgroundColor: "#292632",
    borderRadius: 16,
    minHeight: 50,
    padding: 14,
    fontSize: 16,
    color: "white",
  },
  wrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 24,
    backgroundColor: "#282532",
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff13",
  },
  thumb: { width: 58, height: 58, borderRadius: 14 },
  page: { gap: 16, padding: 18, paddingBottom: 40 },
});
export function T({ children, style, muted, bold, ...props }) {
  return (
    <Text
      {...props}
      style={[
        { color: muted ? gray : "white", fontSize: 15 },
        bold && { fontWeight: "600" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Icon({ name, size = 21, color = "white" }) {
  return <Ionicons name={name} size={size} color={color} />;
}
export function Tap({ style, children, disabled, ...props }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        style,
        { opacity: disabled ? 0.45 : pressed ? 0.68 : 1 },
      ]}
      {...props}
    >
      {children}
    </Pressable>
  );
}
export function Circle({ name, label, onPress, primary, disabled }) {
  return (
    <Tap
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[s.circle, primary && { backgroundColor: accent }]}
    >
      <Icon name={name} color={primary ? ink : "white"} />
    </Tap>
  );
}
export function Button({ label, onPress, primary, danger, icon, disabled }) {
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={[
        s.row,
        s.pill,
        {
          justifyContent: "center",
          minHeight: 50,
          backgroundColor: primary ? accent : "#302d3b",
        },
      ]}
    >
      {icon && <Icon name={icon} color={primary ? ink : "white"} />}
      <T bold style={{ color: danger ? "#ff96aa" : primary ? ink : "white" }}>
        {label}
      </T>
    </Tap>
  );
}
export function Row({ icon, label, detail, onPress }) {
  return (
    <Tap onPress={onPress} style={[s.row, { minHeight: 50 }]}>
      {icon && <Icon color={accent} name={icon} />}
      <View style={s.fill}>
        <T bold>{label}</T>
        {!!detail && <T muted>{detail}</T>}
      </View>
      <Icon name="chevron-forward" size={17} color={gray} />
    </Tap>
  );
}
export function Field({ label, ...props }) {
  return (
    <TextInput
      style={s.field}
      placeholderTextColor={gray}
      accessibilityLabel={label}
      placeholder={label}
      {...props}
    />
  );
}
export function Page({ children, ...props }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.page}
      {...props}
    >
      {children}
    </ScrollView>
  );
}
export function Rail({ children }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ gap: 8, alignItems: "center" }}
    >
      {children}
    </ScrollView>
  );
}
export function Choices({ values, value, change }) {
  return (
    <Rail>
      {values.map((v) => (
        <Tap
          key={v}
          accessibilityState={{ selected: value === v }}
          onPress={() => change(v)}
          style={[s.pill, value === v && { backgroundColor: accent }]}
        >
          <T
            bold
            style={{ fontSize: 14, color: value === v ? ink : "#ddd9e9" }}
          >
            {v}
          </T>
        </Tap>
      ))}
    </Rail>
  );
}
export function Data({ path, children, refresh = 0 }) {
  const [state, set] = useState({}),
    [retry, bump] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    set({});
    api(path, undefined, "GET", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) set({ data, path });
      })
      .catch((e) => {
        if (!controller.signal.aborted) set({ error: e.message });
      });
    return () => controller.abort();
  }, [path, retry, refresh]);
  if (state.error)
    return (
      <View style={s.panel}>
        <T>{state.error}</T>
        <Button label="Retry" onPress={() => bump(retry + 1)} />
      </View>
    );
  return state.path === path ? (
    children(state.data)
  ) : (
    <ActivityIndicator color={accent} />
  );
}
