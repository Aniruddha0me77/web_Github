"use client"

import { useState } from "react"
import { LoginForm } from "./login-form"
import { SignupForm } from "./signup-form"

type Mode = "login" | "signup"

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>("login")

  return (
    <div className="animate-liquid-up w-full max-w-md rounded-3xl p-6 sm:p-8 liquid-glass">
      {/* Segmented Liquid Pill Switcher */}
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="relative mb-7 grid grid-cols-2 rounded-2xl border border-white/15 bg-black/20 p-1 backdrop-blur-xl"
      >
        {/* Sliding glass thumb */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl border border-white/30 bg-white/18 shadow-[0_6px_20px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-2xl transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.3,0.64,1)]"
          style={{
            transform: mode === "login" ? "translateX(0%)" : "translateX(100%)",
          }}
        />

        <button
          role="tab"
          aria-selected={mode === "login"}
          type="button"
          onClick={() => setMode("login")}
          className={`relative z-10 rounded-xl py-2.5 text-sm font-medium transition-colors duration-300 ${
            mode === "login"
              ? "text-white"
              : "text-white/60 hover:text-white/85"
          }`}
        >
          Sign in
        </button>

        <button
          role="tab"
          aria-selected={mode === "signup"}
          type="button"
          onClick={() => setMode("signup")}
          className={`relative z-10 rounded-xl py-2.5 text-sm font-medium transition-colors duration-300 ${
            mode === "signup"
              ? "text-white"
              : "text-white/60 hover:text-white/85"
          }`}
        >
          Sign up
        </button>
      </div>

      {/* Smooth directional form transition */}
      <div className="relative overflow-hidden transition-[height] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]">
        {mode === "login" ? (
          <div key="login" className="animate-liquid-left">
            <LoginForm />
          </div>
        ) : (
          <div key="signup" className="animate-liquid-right">
            <SignupForm />
          </div>
        )}
      </div>
    </div>
  )
}
