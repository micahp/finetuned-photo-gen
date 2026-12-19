import React, {
  useEffect,
  useState,
  useContext,
  createContext,
  useMemo,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
const palettes = {
  dark: {
    text: "white",
    muted: "#aaa6b8",
    accent: "#cab4ff",
    accentText: "#cab4ff",
    ink: "#151120",
    panel: "#211f2a",
    field: "#292632",
    pill: "#282532",
    button: "#302d3b",
    subtle: "#ddd9e9",
    circle: "#ffffff13",
    segment: "#ffffff0d",
    image: "#ffffff08",
    border: "#484453",
    line: "#ffffff12",
    sheet: "#25212f",
    progress: "#343241",
    gradient: ["#2b2243", "#13121c", "#100f16"],
    base: ["#191723", "#100f16"],
  },
  light: {
    text: "#0f172a",
    muted: "#64748b",
    accent: "#00dfd8",
    accentText: "#087e80",
    ink: "#0f172a",
    panel: "#ffffff",
    field: "#f1f5f9",
    pill: "#e2e8f0",
    button: "#e2e8f0",
    subtle: "#334155",
    circle: "#e2e8f0",
    segment: "#e2e8f0",
    image: "#f1f5f9",
    border: "#cbd5e1",
    line: "#e2e8f0",
    sheet: "#ffffff",
    progress: "#e2e8f0",
    gradient: ["#ffffff", "#f8fafc", "#f1f5f9"],
    base: ["#ffffff", "#f8fafc"],
  },
};
const ThemeContext = createContext(null);
export function useTheme() {
  return useContext(ThemeContext);
}
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("dark");
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("fine-photos-theme")
      .then((v) => {
        if (active && (v === "light" || v === "dark")) setTheme(v);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const change = (v) => {
    setTheme(v);
    AsyncStorage.setItem("fine-photos-theme", v).catch(() => {});
  };
  const value = useMemo(() => {
    const colors = palettes[theme];
    const styles = StyleSheet.create({
      ...s,
      panel: { ...s.panel, backgroundColor: colors.panel },
      field: { ...s.field, backgroundColor: colors.field, color: colors.text },
      pill: { ...s.pill, backgroundColor: colors.pill },
      circle: { ...s.circle, backgroundColor: colors.circle },
    });
    return {
      s: styles,
      colors,
      accent: colors.accent,
      ink: colors.ink,
      gray: colors.muted,
      isDark: theme === "dark",
      theme,
      setTheme: change,
    };
  }, [theme]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
export function T({ children, style, muted, bold, ...props }) {
  const { gray, colors } = useTheme();

  return (
    <Text
      {...props}
      style={[
        { color: muted ? gray : colors.text, fontSize: 15 },
        bold && { fontWeight: "600" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Icon({ name, size = 21, color }) {
  const { colors } = useTheme();

  return <Ionicons name={name} size={size} color={color || colors.text} />;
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
  const { s, accent, ink, colors } = useTheme();

  return (
    <Tap
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[s.circle, primary && { backgroundColor: accent }]}
    >
      <Icon name={name} color={primary ? ink : colors.text} />
    </Tap>
  );
}
export function Button({ label, onPress, primary, danger, icon, disabled }) {
  const { s, accent, ink, colors, isDark } = useTheme();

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
          backgroundColor: primary ? accent : colors.button,
        },
      ]}
    >
      {icon && <Icon name={icon} color={primary ? ink : colors.text} />}
      <T
        bold
        style={{
          color: danger
            ? isDark
              ? "#ff96aa"
              : "#b91c1c"
            : primary
              ? ink
              : colors.text,
        }}
      >
        {label}
      </T>
    </Tap>
  );
}
export function Row({ icon, label, detail, onPress }) {
  const { s, accent, gray } = useTheme();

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
  const { s, gray } = useTheme();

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
  const { s } = useTheme();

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
  const { s, accent, ink, colors } = useTheme();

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
            style={{ fontSize: 14, color: value === v ? ink : colors.subtle }}
          >
            {v}
          </T>
        </Tap>
      ))}
    </Rail>
  );
}
export function Data({ path, children, refresh = 0 }) {
  const { s, accent } = useTheme();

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
