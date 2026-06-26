import React, { useState } from "react";
import { Sparkles, Mail, Lock, User as UserIcon, Briefcase, Globe, ArrowRight } from "lucide-react";
import { User } from "../types";
import ThemeToggle from "./ThemeToggle";

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी (Hindi)" },
  { code: "es", name: "Español (Spanish)" },
  { code: "fr", name: "Français (French)" },
  { code: "ar", name: "العربية (Arabic)" },
  { code: "bn", name: "বাংলা (Bengali)" },
  { code: "mr", name: "मराठी (Marathi)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "ta", name: "தமிழ் (Tamil)" }
];

const OCCUPATIONS = [
  "Concerned Citizen",
  "Resident Advocate",
  "Civic Mentor",
  "Municipal Inspector",
  "PWD Engineer",
  "Local Volunteer",
  "Urban Planner"
];

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [language, setLanguage] = useState("English");
  const [occupation, setOccupation] = useState("Concerned Citizen");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in email and password.");
      return;
    }

    if (isSignUp && !name) {
      setError("Please enter your name.");
      return;
    }

    const userData: User = {
      name: isSignUp ? name.trim() : name || email.split("@")[0],
      email: email.trim().toLowerCase(),
      language,
      occupation
    };

    // Save active session
    localStorage.setItem("pulsepoint_user", JSON.stringify(userData));
    onLoginSuccess(userData);
  };

  const triggerMockAutofill = () => {
    setName("Aarav Mehta");
    setEmail("aarav.mehta@citymail.org");
    setPassword("securepwd123");
    setLanguage("हिन्दी (Hindi)");
    setOccupation("Resident Advocate");
  };

  return (
    <div id="auth-screen-container" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col justify-between transition-colors duration-300 overflow-x-hidden relative">
      
      {/* Decorative Blur Spheres */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header with Theme Switcher */}
      <header className="p-4 flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 bg-white/70 dark:bg-slate-900/40 backdrop-blur-md z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-md">
            <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
          </div>
          <span className="font-bold text-base bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 font-display">
            PulsePoint AI
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 z-10 my-6">
        <div id="auth-card" className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl transition-all">
          
          {/* App Slogan / Intro */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200/30 dark:border-blue-800/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Civic Intelligence Hub
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white font-display">
              {isSignUp ? "Create Civic Account" : "Welcome Back"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {isSignUp 
                ? "Join the autonomous hazard resolution network" 
                : "Log back in to review your reported hazards"}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/40 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400 font-medium">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isSignUp && (
              <>
                {/* Full Name */}
                <div className="flex flex-col gap-1">
                  <label htmlFor="auth-name-input" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1">
                    Your Full Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                      <UserIcon className="w-4 h-4" />
                    </span>
                    <input
                      id="auth-name-input"
                      type="text"
                      placeholder="e.g., Aarav Mehta"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                {/* Occupation/Role selection */}
                <div className="flex flex-col gap-1">
                  <label htmlFor="auth-occupation" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1">
                    Civic Role
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                      <Briefcase className="w-4 h-4" />
                    </span>
                    <select
                      id="auth-occupation"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {OCCUPATIONS.map((occ) => (
                        <option key={occ} value={occ} className="text-black bg-white">
                          {occ}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Language selection */}
                <div className="flex flex-col gap-1">
                  <label htmlFor="auth-language" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1">
                    Preferred Language
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                      <Globe className="w-4 h-4" />
                    </span>
                    <select
                      id="auth-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.name} className="text-black bg-white">
                          {lang.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Email */}
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-email-input" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  id="auth-email-input"
                  type="email"
                  placeholder="name@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-password-input" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="auth-password-input"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              className="mt-2 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-blue-100 dark:shadow-none hover:shadow-lg cursor-pointer"
            >
              <span>{isSignUp ? "Create Account & Continue" : "Log In & Continue"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Toggle Login/SignUp */}
          <div className="mt-6 pt-5 border-t border-slate-150 dark:border-slate-800/50 text-center">
            <button
              id="auth-switch-mode"
              onClick={() => {
                setError("");
                setIsSignUp(!isSignUp);
              }}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {isSignUp 
                ? "Already have an account? Log In" 
                : "Don't have an account? Create one"}
            </button>
          </div>

          {/* Demo Auto-fill Helper */}
          <div className="mt-4 text-center">
            <button
              id="auth-demo-autofill"
              onClick={triggerMockAutofill}
              className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 bg-slate-100 dark:bg-slate-800/50 px-2.5 py-1 rounded-md cursor-pointer transition-colors"
            >
              ⚡ Fast Demo Auto-fill
            </button>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 text-center text-[10px] text-slate-400 dark:text-slate-600">
        © 2026 PulsePoint AI. All data encrypted and processed with Gemini-3.5-Flash.
      </footer>
    </div>
  );
}
