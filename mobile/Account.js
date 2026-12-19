import { useTheme } from "./ui";
import React, { useState } from "react";
import { Linking, View, Share, Switch } from "react-native";
import { api, authenticate, logout } from "./api";
import { Data, Field, T, Row, Page, s, Button, accent, Tap } from "./ui";
import policies from "./legal.json";

const legal = {
  "Privacy policy": "privacy",
  "Terms of service": "terms",
  "Terms of use": "terms-of-use",
  "Cookie policy": "cookies",
  "DMCA policy": "dmca",
};
const plans = [
  ["Free", 0, 50],
  ["Creator", 20, 500],
  ["Pro", 40, 1000],
  ["Ultra", 99, 5000],
];
export function Auth({ screen, run, go, signedIn, replace }) {
  const { s } = useTheme();

  const register = screen === "Sign up";
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [created, setCreated] = useState(false);
  const signup = register && !created;
  async function submit() {
    const address = email.trim().toLowerCase();
    if (signup) {
      await api("auth/register", {
        name: name.trim(),
        email: address,
        password,
      });
      setCreated(true);
    }
    signedIn(await authenticate(address, password));
  }
  return (
    <Page>
      <T style={s.title}>{signup ? "Create your account" : "Welcome back"}</T>
      <T muted>
        {created
          ? "Account created. Sign in to continue."
          : "Use your Fine Photo Gen account to access your credits, models and gallery."}
      </T>
      {signup && (
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
      )}
      <Field
        label="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        label="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete={signup ? "new-password" : "current-password"}
        value={password}
        onChangeText={setPassword}
      />
      <Button
        primary
        disabled={!email.trim() || !password || (signup && !name.trim())}
        label={signup ? "Create account" : "Sign in"}
        onPress={() => run(submit)}
      />
      <Button
        label={signup ? "Already registered? Sign in" : "Create a new account"}
        onPress={() => replace(signup ? "Sign in" : "Sign up")}
      />
      <Row label="Terms of service" onPress={() => go("Terms of service")} />
      <Row label="Privacy policy" onPress={() => go("Privacy policy")} />
    </Page>
  );
}
export function Guest({ go, screen }) {
  const { s } = useTheme();

  return (
    <Page>
      <View style={s.panel}>
        <T style={s.title}>
          {screen === "Gallery" ? "Your generations" : "Fine Photos"}
        </T>
        <T muted>
          Sign in to see your photos, videos, credits and custom models.
        </T>
        <Button primary label="Sign in" onPress={() => go("Sign in")} />
        <Button label="Sign up" onPress={() => go("Sign up")} />
      </View>
      <Row label="Plans" icon="diamond-outline" onPress={() => go("Plans")} />
      <Row
        label="Legal"
        icon="document-text-outline"
        onPress={() => go("Legal")}
      />
    </Page>
  );
}
function Metrics({ data }) {
  const { s } = useTheme();

  return (
    <View style={s.panel}>
      {Object.entries(data).map(([k, v]) => (
        <View key={k} style={s.spread}>
          <T muted style={{ textTransform: "capitalize" }}>
            {k.replace(/([A-Z])/g, " $1").toLowerCase()}
          </T>
          <T bold>
            {typeof v === "number" ? v.toLocaleString() : String(v)}
            {k === "percentageUsed" ? "%" : ""}
          </T>
        </View>
      ))}
    </View>
  );
}
function Billing({ user, run, go, version }) {
  const { s, colors } = useTheme();

  const checkout = (plan) =>
    run(async () => {
      const { url } = await (plan
        ? api("stripe/create-checkout-session", {
            priceId: plan.toLowerCase(),
            mode: "subscription",
          })
        : api("stripe/customer-portal", {}));
      if (!/^https:\/\/(checkout|billing)\.stripe\.com\//i.test(url))
        throw Error("Unexpected billing address.");
      await Linking.openURL(url);
    });
  function list(account) {
    const active = account?.subscriptionPlan?.toLowerCase() || "free";
    return (
      <>
        {account && (
          <>
            <T style={s.title}>{account.credits} credits</T>
            <T muted>
              {active} · {account.subscriptionStatus}
            </T>
            {(user.stripeCustomerId || active !== "free") && (
              <Button label="Manage subscription" onPress={() => checkout()} />
            )}
          </>
        )}
        {plans.map(([name, price, credits]) => (
          <View style={s.panel} key={name}>
            <View style={s.spread}>
              <T bold style={{ fontSize: 20 }}>
                {name}
              </T>
              <T>${price} / month</T>
            </View>
            <T muted>{credits.toLocaleString()} credits per month</T>
            {!account ? (
              <Button
                label="Sign in to continue"
                onPress={() => go("Sign in")}
              />
            ) : active === name.toLowerCase() ? (
              <T style={{ color: colors.accentText }}>Current plan</T>
            ) : (
              price > 0 && (
                <Button
                  label={
                    active === "free"
                      ? "Continue to Stripe"
                      : "Change in billing portal"
                  }
                  onPress={() => checkout(active === "free" ? name : null)}
                />
              )
            )}
          </View>
        ))}
      </>
    );
  }
  return (
    <Page>
      {user ? (
        <Data path="dashboard/stats" refresh={version}>
          {(r) => list(r.data.user)}
        </Data>
      ) : (
        list()
      )}
    </Page>
  );
}
export function Account(props) {
  const { s, colors } = useTheme();

  const { screen, user, go, run, signOut, version } = props;
  if (screen === "Legal")
    return (
      <Page>
        {Object.keys(legal).map((k) => (
          <Row key={k} label={k} onPress={() => go(k)} />
        ))}
      </Page>
    );
  if (legal[screen])
    return (
      <Page>
        {policies[legal[screen]].map(([tag, text], i) => (
          <T
            key={i}
            style={{ lineHeight: 24, fontSize: tag === "h2" ? 20 : 16 }}
            bold={tag.startsWith("h")}
          >
            {tag === "li" ? "• " : ""}
            {text}
          </T>
        ))}
      </Page>
    );
  if (screen === "Plans" || screen === "Billing") return <Billing {...props} />;
  if (!user) return <Guest {...props} />;
  const row = (name, icon) => (
    <Row key={name} label={name} icon={icon} onPress={() => go(name)} />
  );
  if (screen === "Analytics")
    return (
      <Page>
        <Data path="dashboard/usage-analytics" refresh={version}>
          {({ data }) => (
            <>
              <T bold>This period</T>
              <Metrics data={data.currentPeriod} />
              <T bold>All time</T>
              <Metrics data={data.allTime} />
              <T bold>Recent transactions</T>
              {data.recentTransactions.map((t) => (
                <View style={s.panel} key={t.id}>
                  <T>{t.description}</T>
                  <T muted>
                    {new Date(t.createdAt).toLocaleDateString()} · {t.amount}{" "}
                    credits · Balance {t.balanceAfter}
                  </T>
                </View>
              ))}
            </>
          )}
        </Data>
      </Page>
    );
  if (screen === "Settings")
    return (
      <Page>
        {row("Profile", "person-outline")}
        {row("Password", "key-outline")}
        {row("Notifications", "notifications-outline")}
        <Row
          icon="download-outline"
          label="Share account summary"
          detail="Includes name, email and export date only"
          onPress={() =>
            run(async () => {
              const { user } = await api("user/export");
              await Share.share({ message: JSON.stringify(user, null, 2) });
            })
          }
        />
        {row("Delete account", "trash-outline")}
      </Page>
    );
  if (screen === "Notifications")
    return (
      <Page>
        <T muted>
          These are the server defaults. The service doesn’t save notification
          changes yet.
        </T>
        <Data path="user/settings">
          {({ data }) => (
            <>
              {Object.entries(data).map(([k, v]) => (
                <View style={s.spread} key={k}>
                  <T style={{ textTransform: "capitalize" }}>
                    {k.replace(/([A-Z])/g, " $1")}
                  </T>
                  <Switch disabled value={v} />
                </View>
              ))}
            </>
          )}
        </Data>
      </Page>
    );
  if (["Profile", "Password", "Delete account"].includes(screen))
    return (
      <Page>
        {screen === "Profile" && (
          <View style={s.panel}>
            <T bold>{user.name}</T>
            <T>{user.email}</T>
          </View>
        )}
        <T>
          {screen === "Delete account"
            ? "Account deletion requires support. Sending a request does not cancel a subscription or delete your files."
            : "The service does not currently save changes here. Contact support for help. Never send a password by email."}
        </T>
        <Button
          label="Email support"
          onPress={() =>
            run(() =>
              Linking.openURL(
                "mailto:theinnotivehype@gmail.com?subject=" +
                  encodeURIComponent("Fine Photos – " + screen),
              ),
            )
          }
        />
      </Page>
    );
  return (
    <Page>
      <T style={s.title}>{user.name || "Your studio"}</T>
      <T muted>{user.email}</T>
      <Data path="dashboard/stats" refresh={version}>
        {({ data }) => (
          <>
            <Tap style={s.panel} onPress={() => go("Billing")}>
              <T style={[s.title, { color: colors.accentText }]}>
                {data.user.credits} credits
              </T>
              <T>
                {data.user.subscriptionPlan || "Free"} plan · Manage billing →
              </T>
            </Tap>
            <Metrics data={data.stats} />
          </>
        )}
      </Data>
      <View style={s.panel}>
        {row("Models", "cube-outline")}
        {row("Training", "pulse-outline")}
        {row("Analytics", "stats-chart-outline")}
        {row("Billing", "diamond-outline")}
      </View>
      <View style={s.panel}>
        {row("Settings", "settings-outline")}
        {row("Legal", "document-text-outline")}
        {user.isAdmin && row("Admin", "shield-outline")}
      </View>
      <Button
        label="Sign out"
        onPress={() =>
          run(async () => {
            await logout();
            signOut();
          })
        }
      />
    </Page>
  );
}
