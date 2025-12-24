"use client"

import { useState } from "react"

import Register from "@modules/account/components/register"
import Login from "@modules/account/components/login"

export enum LOGIN_VIEW {
  SIGN_IN = "sign-in",
  REGISTER = "register",
}

const LoginTemplate = () => {
  const [currentView, setCurrentView] = useState("sign-in")

  return (
    <div className="w-full flex justify-center py-24 min-h-screen bg-brand-black relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-brand-lime/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-brand-white/5 rounded-full blur-3xl pointer-events-none" />

      <div className="z-10 w-full max-w-md bg-brand-surface border border-brand-dark p-8 md:p-12 shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all">
        {currentView === "sign-in" ? (
          <Login setCurrentView={setCurrentView} />
        ) : (
          <Register setCurrentView={setCurrentView} />
        )}
      </div>
    </div>
  )
}

export default LoginTemplate
