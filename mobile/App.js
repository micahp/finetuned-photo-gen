import { useTheme } from "./ui";
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  BackHandler,
  ActivityIndicator,
  Image,
  AppState,
  Keyboard,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  T,
  Tap,
  Circle,
  Icon,
  Button,
  Page,
  s,
  accent,
  gray,
  ThemeProvider,
} from "./ui";
import { Studio, initial, Explorer, Options } from "./Studio";
import { looks } from "./templates";
import { Gallery, Preview, NewModel, Models } from "./Library";
import { Auth, Guest, Account } from "./Account";
import { api } from "./api";
const tabs = {
  Create: "sparkles",
  Explorer: "compass",
  Gallery: "images",
  Account: "person-circle",
};
function Shell() {
  const { s, accent, gray, colors, isDark, setTheme } = useTheme();

  const [stack, navigate] = useState([{ screen: "Create" }]),
    [draft, setDraft] = useState(initial),
    [user, setUser] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [version, bump] = useState(0);
  const locked = useRef(false),
    videoSeen = useRef(false);
  const { screen, item } = stack.at(-1);
  const refresh = () => bump((n) => n + 1);
  const patch = (obj) => setDraft((d) => ({ ...d, ...obj }));
  function move(next) {
    Keyboard.dismiss();
    fail("");
    navigate(next);
  }
  const root = (screen) => move([{ screen }]);
  function go(screen, item) {
    if (screen === "Create videos") {
      if (videoSeen.current) return;
      videoSeen.current = true;
    }
    move([...stack, { screen, item }]);
  }
  const replace = (screen) => move([...stack.slice(0, -1), { screen }]);
  const back = () =>
    stack.length > 1 ? move(stack.slice(0, -1)) : root("Create");
  function openDraft(obj) {
    setDraft({ ...initial, ...obj });
    root("Create");
  }
  function signOut() {
    setUser(null);
    openDraft({});
  }
  function signedIn(u) {
    setUser(u);
    refresh();
    back();
  }
  useEffect(() => {
    let active = true;
    if (process.env.EXPO_PUBLIC_API_URL)
      api("auth/session")
        .then((r) => {
          if (active && r.user?.id) setUser(r.user);
        })
        .catch(() => {});
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") refresh();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (busy) return true;
      if (screen === "Create") return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack, busy]);
  async function run(fn) {
    if (locked.current) return;
    locked.current = true;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 401 && user) {
        setUser(null);
        move([{ screen: "Create" }, { screen: "Sign in" }]);
      }
      fail(e.message || "Something went wrong.");
    } finally {
      locked.current = false;
      wait(false);
    }
  }
  const props = {
    user,
    screen,
    item,
    version,
    refresh,
    openDraft,
    back,
    go,
    replace,
    root,
    signedIn,
    signOut,
    run,
    draft,
    patch,
    busy,
  };
  function content() {
    switch (screen) {
      case "Create":
        return <Studio {...props} />;
      case "Explorer":
        return (
          <Explorer
            remix={(x) =>
              openDraft({
                mode: x[1] === "Video" ? "Video" : "Generate",
                prompt: x[3],
                ratio: x[1] === "Video" ? "9:16" : "1:1",
              })
            }
          />
        );
      case "Format":
        return <Options {...props} />;
      case "Create videos":
        return (
          <View style={s.fill}>
            <Studio {...props} />
            <View
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: "#08071099",
                justifyContent: "flex-end",
              }}
            >
              <View
                style={{
                  maxHeight: "95%",
                  backgroundColor: colors.sheet,
                  borderTopLeftRadius: 32,
                  borderTopRightRadius: 32,
                }}
              >
                <View
                  style={{
                    alignSelf: "center",
                    height: 4,
                    width: 52,
                    borderRadius: 2,
                    backgroundColor: gray,
                    marginTop: 10,
                  }}
                />
                <Page>
                  <View
                    style={[s.row, { justifyContent: "center", height: 180 }]}
                  >
                    {looks.slice(-3).map(([name, , source], i) => (
                      <Image
                        key={name}
                        source={source}
                        style={{
                          width: "36%",
                          height: 130,
                          borderRadius: 22,
                          marginHorizontal: -11,
                          transform: [{ rotate: (i - 1) * 9 + "deg" }],
                        }}
                      />
                    ))}
                  </View>
                  <T style={s.title}>Bring a still to life</T>
                  <T>
                    Start with a prompt or choose a photo as the opening frame.
                  </T>
                  <T>
                    Pick a duration and format, then describe how the camera or
                    subject should move.
                  </T>
                  <T muted>
                    Follow the render in Gallery. When it finishes, play it back
                    or share the clip.
                  </T>
                  <Button primary label="Try it" onPress={back} />
                </Page>
              </View>
            </View>
          </View>
        );
      case "Gallery":
        return user ? <Gallery {...props} /> : <Guest {...props} />;
      case "Preview":
        return <Preview {...props} />;
      case "New model":
        return <NewModel {...props} />;
      case "Admin":
        if (!user?.isAdmin) return null;
      case "Training":
      case "Training job":
      case "Models":
      case "Model details":
        return <Models {...props} />;
      case "Sign up":
      case "Sign in":
        return <Auth {...props} />;
      default:
        return <Account {...props} />;
    }
  }
  return (
    <LinearGradient
      colors={screen === "Create" ? colors.gradient : colors.base}
      style={s.fill}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <SafeAreaView
        style={[s.fill, { width: "100%", maxWidth: 640, alignSelf: "center" }]}
      >
        <KeyboardAvoidingView
          style={s.fill}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[s.spread, { paddingHorizontal: 16, minHeight: 60 }]}>
            {stack.length > 1 && (
              <Circle label="Back" name="chevron-back" onPress={back} />
            )}
            {screen === "Create" && (
              <Image
                source={require("./assets/brand/logo.png")}
                style={{ width: 34, height: 34 }}
                resizeMode="contain"
              />
            )}
            <T style={[s.fill, s.title]}>
              {screen === "Create" ? "Fine Photos" : screen}
            </T>
            {[
              "Gallery",
              "Models",
              "Training",
              "Training job",
              "Model details",
              "Admin",
              "Analytics",
              "Account",
              "Billing",
            ].includes(screen) &&
              user && (
                <Circle label="Refresh" name="refresh" onPress={refresh} />
              )}
            {screen === "Create" && (
              <Circle
                label={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                name={isDark ? "sunny-outline" : "moon-outline"}
                onPress={() => setTheme(isDark ? "light" : "dark")}
              />
            )}
            {screen === "Create" && (
              <Tap
                style={[s.row, s.pill, { gap: 6 }]}
                onPress={() => go(user ? "Billing" : "Sign in")}
              >
                <Icon
                  name={user ? "diamond-outline" : "person-outline"}
                  size={16}
                  color={colors.accentText}
                />
                <T bold>{user ? "Plan" : "Sign in"}</T>
              </Tap>
            )}
          </View>
          {!!error && (
            <View
              style={[
                s.row,
                { paddingHorizontal: 16, backgroundColor: "#582c40" },
              ]}
            >
              <T accessibilityRole="alert" style={s.fill}>
                {error}
              </T>
              <Circle label="Dismiss" name="close" onPress={() => fail("")} />
            </View>
          )}
          <View key={screen} style={s.fill}>
            {content()}
          </View>
          {stack.length === 1 && (
            <View
              style={[
                s.row,
                {
                  paddingVertical: 10,
                  gap: 0,
                  borderTopWidth: 1,
                  borderColor: colors.line,
                },
              ]}
            >
              {Object.entries(tabs).map(([name, icon]) => (
                <Tap
                  key={name}
                  accessibilityState={{ selected: screen === name }}
                  style={[s.fill, { alignItems: "center", gap: 5 }]}
                  onPress={() => root(name)}
                >
                  <Icon
                    name={icon + (screen === name ? "" : "-outline")}
                    size={24}
                    color={screen === name ? colors.accentText : gray}
                  />
                  <T
                    bold
                    style={{
                      fontSize: 12,
                      color: screen === name ? colors.accentText : gray,
                    }}
                  >
                    {name}
                  </T>
                </Tap>
              ))}
            </View>
          )}
        </KeyboardAvoidingView>
        {busy && (
          <View
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#100e1988",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="large" color={accent} />
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Shell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
