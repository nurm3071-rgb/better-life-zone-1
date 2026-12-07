"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";

async function sendAuthRequest(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  let data = {};
  if (response.status !== 204) {
    const responseBody = await response.text();
    if (response.headers.get("content-type")?.includes("application/json")) {
      try {
        data = responseBody ? JSON.parse(responseBody) : {};
      } catch {
        throw new Error("The authentication server returned an invalid response.");
      }
    } else if (!response.ok) {
      throw new Error("Authentication service is unavailable. Check that the API is running and MongoDB is configured.");
    } else {
      throw new Error("The authentication server returned an unexpected response.");
    }
  }

  if (!response.ok) throw new Error(data.message || "Unable to complete your request.");
  return data;
}

const pageContent = {
  login: {
    title: "Welcome back",
    intro: "Sign in to your Better Life Zone account.",
    submit: "Sign in",
  },
  register: {
    title: "Create your account",
    intro: "Join us for thoughtful finds and a little more good.",
    submit: "Create account",
  },
  forgot: {
    title: "Forgot your password?",
    intro: "Enter the email address linked to your account. If it exists, we’ll email you a reset link.",
    submit: "Send reset link",
  },
  reset: {
    title: "Choose a new password",
    intro: "Choose a strong password. Your reset link expires after one hour.",
    submit: "Save new password",
  },
};

export default function AuthPage({ mode, resetToken = "" }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [completed, setCompleted] = useState(false);
  const copy = pageContent[mode];

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());

    try {
      if (mode === "login" || mode === "register") {
        await sendAuthRequest(`/api/auth/${mode}`, values);
        router.push("/");
        router.refresh();
      } else if (mode === "forgot") {
        const result = await sendAuthRequest("/api/auth/forgot-password", {
          email: values.email,
        });
        setMessage(result.message);
      } else {
        const result = await sendAuthRequest("/api/auth/reset-password", {
          token: resetToken,
          password: values.password,
        });
        setMessage(result.message);
        setCompleted(true);
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to complete your request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="eyebrow auth-home-link" href="/">
          BETTER LIFE ZONE
        </Link>
        <h1 id="auth-title">{t(copy.title)}</h1>
        <p className="account-intro">{t(copy.intro)}</p>

        {(mode !== "reset" || resetToken) && !completed && (
          <form className="account-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <label>
                {t("Full name")}
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  minLength="2"
                  maxLength="100"
                  required
                />
              </label>
            )}
            {mode !== "reset" && (
              <label>
                {t("Email address")}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            )}
            {(mode === "login" || mode === "register" || mode === "reset") && (
              <label>
                {t(mode === "reset" ? "New password" : "Password")}
                <span className="password-input-wrap">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    minLength="8"
                    maxLength="72"
                    required
                  />
                  <button
                    className="password-visibility-toggle"
                    type="button"
                    aria-label={t(showPassword ? "Hide password" : "Show password")}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
                  </button>
                </span>
              </label>
            )}
            {error && <p className="account-error" role="alert">{t(error)}</p>}
            <button className="checkout-button" type="submit" disabled={busy}>
              {busy ? t("Please wait...") : t(copy.submit)}
            </button>
          </form>
        )}

        {message && <p className="account-message" role="status">{t(message)}</p>}

        {mode === "reset" && !resetToken && (
          <p className="account-error" role="alert">
            {t("This reset link is missing or invalid. Request a new link.")}
          </p>
        )}

        <nav className="account-links" aria-label={t("Account links")}>
          {mode === "login" && (
            <>
              <Link href="/forgot-password">{t("Forgot password?")}</Link>
              <span>{t("New here?")}</span>
              <Link href="/register">{t("Create an account")}</Link>
            </>
          )}
          {mode === "register" && (
            <>
              <span>{t("Already have an account?")}</span>
              <Link href="/sign-in">{t("Sign in")}</Link>
            </>
          )}
          {mode === "forgot" && (
            <Link href="/sign-in">{t("Back to sign in")}</Link>
          )}
          {mode === "reset" && (
            <Link href="/sign-in">{t("Back to sign in")}</Link>
          )}
        </nav>
      </section>
    </main>
  );
}
