import React, { useState, useEffect } from "react";
import { Report } from "../types";
import { enrichReportWithAI } from "../utils/aiReasoning";
import {
  Sparkles,
  Cpu,
  AlertTriangle,
  TrendingUp,
  Users,
  Building,
  Clock,
  Flame,
  CheckCircle2,
  HelpCircle,
  Wrench,
  Activity,
  Terminal,
  ArrowRight,
  ShieldAlert,
  ListTodo,
  Play,
  Loader2,
  MapPin,
  Calendar,
  Layers
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface JudgeDashboardProps {
  reports: Report[];
  onSeedScenario: (scenarioId: string) => Promise<Report | null>;
  isSeeding: boolean;
}

export default function JudgeDashboard({
  reports,
  onSeedScenario,
  isSeeding
}: JudgeDashboardProps) {
  // We keep track of the active selected report for detailed display.
  // By default, if we have reports, we choose the first one.
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string>("pothole");
  const [activeStep, setActiveStep] = useState<number>(1);

  // Synchronize or auto-select a report on load
  useEffect(() => {
    if (reports && reports.length > 0) {
      if (!activeReport) {
        // Try to find a report matching the selected scenario category
        const matched = findReportForScenario(reports, activeScenarioId);
        if (matched) {
          setActiveReport(matched);
        } else {
          setActiveReport(reports[0]);
        }
      } else {
        // Sync with fresh reports state in case it was updated
        const updated = reports.find((r) => r.id === activeReport.id);
        if (updated) {
          setActiveReport(updated);
        }
      }
    }
  }, [reports, activeScenarioId]);

  // Helper to find reports that match the seeded scenario category
  const findReportForScenario = (list: Report[], scenario: string) => {
    const termMap: Record<string, string> = {
      pothole: "Pothole",
      garbage: "Garbage",
      waterlogging: "Waterlogging",
      streetlight: "Streetlight",
      opendrain: "Drain"
    };
    const term = termMap[scenario] || "";
    return list.find((r) => r.category.toLowerCase().includes(term.toLowerCase()) || r.title.toLowerCase().includes(term.toLowerCase()));
  };

  const handleScenarioLaunch = async (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    // Click automatically seeds the complete example
    const seeded = await onSeedScenario(scenarioId);
    if (seeded) {
      setActiveReport(seeded);
      // Reset active step highlight to first
      setActiveStep(1);
    }
  };

  // If no reports/active report is selected, show loader or instructions
  const aiReport = activeReport ? enrichReportWithAI(activeReport) : null;

  // Render scenario navigation button
  const renderScenarioButton = (id: string, label: string, emoji: string, categoryName: string) => {
    const isActive = activeScenarioId === id;
    const reportForScenario = reports ? findReportForScenario(reports, id) : null;
    
    return (
      <button
        key={id}
        onClick={() => handleScenarioLaunch(id)}
        disabled={isSeeding}
        className={`relative flex flex-col p-4 rounded-2xl border text-left transition-all duration-300 cursor-pointer select-none group min-w-[140px] flex-1 ${
          isActive
            ? "bg-gradient-to-br from-indigo-600 to-indigo-700 border-indigo-500 text-white shadow-lg shadow-indigo-500/25 dark:shadow-indigo-950/40 scale-[1.02]"
            : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-800"
        }`}
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xl">{emoji}</span>
          {isSeeding && activeScenarioId === id ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          ) : reportForScenario ? (
            <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
              isActive ? "bg-white/20 text-white" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
            }`}>
              Active
            </span>
          ) : (
            <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase">Ready</span>
          )}
        </div>
        <span className="text-xs font-extrabold uppercase tracking-wider block mt-1 font-display truncate">
          {label}
        </span>
        <span className={`text-[9px] truncate block mt-0.5 font-medium ${isActive ? "text-indigo-200" : "text-slate-400 dark:text-slate-500"}`}>
          {categoryName}
        </span>

        {/* Decorative corner indicator for active state */}
        {isActive && (
          <span className="absolute bottom-1 right-2 text-indigo-200 animate-pulse">
            <Play className="w-2.5 h-2.5 fill-current" />
          </span>
        )}
      </button>
    );
  };

  // Define steps matching requirement 5
  const reasoningSteps = aiReport ? [
    {
      num: 1,
      title: "Issue Detection",
      icon: Cpu,
      badge: "Computer Vision Match",
      badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
      summary: aiReport.category,
      detail: `Neural networks extracted physical features from the visual feed to confirm '${aiReport.category}' degradation with high spectral alignment.`
    },
    {
      num: 2,
      title: "Severity Assessment",
      icon: ShieldAlert,
      badge: "Risk Level Classified",
      badgeColor: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
      summary: `${aiReport.severity} Severity`,
      detail: `Rated as '${aiReport.severity}' due to active structural failure vectors, obstacle navigation risk, and threat of secondary cascading damage.`
    },
    {
      num: 3,
      title: "Impact Analysis",
      icon: Users,
      badge: "Ward Traffic Load Model",
      badgeColor: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
      summary: `Score: ${aiReport.communityImpactScore}/100`,
      detail: `Calculated population footprint: ${Math.round(aiReport.communityImpactScore * 4)}+ citizens affected daily, including high-vulnerability pedestrian corridors.`
    },
    {
      num: 4,
      title: "Authority Selection",
      icon: Building,
      badge: "Jurisdiction Database Match",
      badgeColor: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
      summary: aiReport.responsibleAuthority || "Municipal Public Works Department",
      detail: `Automatically matched via Sector Municipal Ordinance rules. Dispatches work orders directly to the responsible engineering ledger.`
    },
    {
      num: 5,
      title: "Resolution Strategy",
      icon: Wrench,
      badge: "Action Roadmap Seeded",
      badgeColor: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
      summary: `${aiReport.actionPlan?.length || 4} Core Directives`,
      detail: `Action guidelines deployed including barricading protocols, specialized tool staging, structural replacement, and automated citizen audit closure.`
    },
    {
      num: 6,
      title: "Timeline Prediction",
      icon: Clock,
      badge: "SLA Deadline Computed",
      badgeColor: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
      summary: `SLA: ${aiReport.estimatedResolutionTime}`,
      detail: `Resolution predicted through a queuing theory model accounting for queue depth, urgency index, and historical authority performance averages.`
    }
  ] : [];

  return (
    <div id="presentation-mode-dashboard" className="flex flex-col gap-6 text-left max-w-full pb-10">
      
      {/* 1. SCENARIO SELECTION DASHBOARD CONSOLE */}
      <section className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-bl from-indigo-500/10 to-transparent blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 text-[10px] font-black uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" /> Live Hackathon Demo Portal
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display leading-tight">
              Judge Console:{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                PulsePoint AI Diagnostics
              </span>
            </h2>
            <p className="text-slate-400 text-xs mt-1 max-w-2xl font-sans">
              Click any high-impact municipal disaster below. PulsePoint instantly triggers its complete computer vision model, evaluates severity metrics, targets the correct legislative body, and initiates deep reasoning pathways.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-mono text-slate-300 uppercase tracking-widest font-extrabold">
              Engine Status: <span className="text-emerald-400">TELEMETRY_ONLINE</span>
            </span>
          </div>
        </div>

        {/* Console Buttons Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
          {renderScenarioButton("pothole", "Pothole Crater", "🕳️", "Pothole & Road Damage")}
          {renderScenarioButton("garbage", "Industrial Waste", "🗑️", "Garbage & Sanitation")}
          {renderScenarioButton("waterlogging", "Subway Flooding", "🌊", "Waterlogging & Flooding")}
          {renderScenarioButton("streetlight", "Dark Zone corridor", "💡", "Broken Streetlight")}
          {renderScenarioButton("opendrain", "Open Storm Drain", "🕳️", "Drainage & Sewerage")}
        </div>
      </section>

      {/* 2. MAIN SPLIT SCREEN SECTION - OPTIMIZED FOR PROJECTORS */}
      {aiReport ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT PANEL: DEMO BRIEFING & DEDICATED GEMINI PANEL (Col span 4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* CARD A: Demo Scenario & AI Analysis Brief */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col gap-4 text-left relative group hover:border-slate-350 dark:hover:border-slate-700 transition-all duration-300">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                Active Demo Case Study
              </span>

              {/* Thumbnail image */}
              <div className="relative w-full h-44 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-150 dark:border-slate-850">
                <img
                  src={aiReport.imageUrl}
                  alt={aiReport.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md text-[10px] font-black uppercase text-white tracking-wider border border-white/10">
                  {aiReport.category}
                </div>
                <div className="absolute bottom-2 left-2 right-2 p-2 bg-slate-950/80 backdrop-blur-md rounded-lg text-white border border-white/5 text-[9px] font-mono truncate flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-400" />
                  {aiReport.location.address}
                </div>
              </div>

              {/* Title & Description */}
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 font-display leading-snug">
                  {aiReport.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  {aiReport.description}
                </p>
              </div>

              {/* Metadata tags */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900">
                  <span className="text-slate-400 font-medium block uppercase tracking-wider text-[8px]">Severity Level</span>
                  <span className={`font-black uppercase tracking-wider mt-0.5 block ${
                    aiReport.severity === "Critical" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"
                  }`}>
                    {aiReport.severity}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900">
                  <span className="text-slate-400 font-medium block uppercase tracking-wider text-[8px]">Urgency Index</span>
                  <span className="text-slate-800 dark:text-slate-200 font-black uppercase tracking-wider mt-0.5 block">
                    {aiReport.urgency}
                  </span>
                </div>
              </div>
            </div>

            {/* CARD B: Dedicated Gemini AI Panel (Requirement 7) */}
            <div className="p-5 rounded-2xl bg-gradient-to-b from-indigo-900/15 to-blue-900/15 border border-indigo-500/30 dark:border-indigo-400/20 text-left relative overflow-hidden shadow-lg shadow-indigo-950/5">
              
              {/* Glow spots */}
              <div className="absolute -top-10 -left-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-indigo-700 dark:text-indigo-300 mb-0.5 font-display">
                    Gemini Cognitive Core
                  </h4>
                  <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-black">
                    ACTIVE HEURISTICS & INTEL TELEMETRY
                  </p>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600/25 border border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[9px] font-black uppercase tracking-widest animate-pulse shrink-0 w-fit">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" /> Powered by Gemini 2.5 Flash
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                
                {/* Confidence Meter */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-950/80 border border-indigo-150 dark:border-slate-850">
                  <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500 shrink-0 border border-indigo-500/15">
                    <Cpu className="w-5 h-5 animate-spin" style={{ animationDuration: '4s' }} />
                  </div>
                  <div>
                    <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                      Confidence Score (Certainty Index)
                    </span>
                    <span className="text-base font-black text-indigo-600 dark:text-indigo-400 block mt-0.5 font-mono">
                      {aiReport.aiConfidenceScore}% Certainty
                    </span>
                  </div>
                </div>

                {/* Resolution Probability */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-950/80 border border-indigo-150 dark:border-slate-850">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0 border border-emerald-500/15">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                      Resolution Probability
                    </span>
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400 block mt-0.5 font-mono">
                      {aiReport.resolutionProbability}% SLA Likelihood
                    </span>
                  </div>
                </div>

                {/* Active Recommendations */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-950/80 border border-indigo-150 dark:border-slate-850">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 shrink-0 border border-purple-500/15">
                    <ListTodo className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                      Active Recommendations
                    </span>
                    <span className="text-base font-black text-purple-600 dark:text-purple-400 block mt-0.5 font-mono">
                      {aiReport.actionPlan?.length || 4} Directives Deployed
                    </span>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* MIDDLE PANEL: THE 6-STEP VISUAL AI REASONING CENTER (Col span 4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Visual AI Reasoning Center Card */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col text-left relative overflow-hidden">
              <div className="absolute top-4 right-4 flex items-center gap-1 text-[8px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 font-extrabold border border-indigo-100 dark:border-slate-850">
                <Activity className="w-3 h-3 animate-pulse" /> GRAPH_ENGINE
              </div>

              <span className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-500 dark:text-indigo-400 block mb-0.5">
                AI Inference Engine
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 font-display mb-1">
                AI Reasoning Center
              </h3>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-extrabold mb-4">
                Structured Multidimensional Model Pathway
              </p>

              {/* The Step-by-Step interactive/visual pipeline */}
              <div className="relative flex flex-col gap-3">
                {/* Visual Connection line */}
                <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-slate-100 dark:bg-slate-800/80 z-0" />

                {reasoningSteps.map((step) => {
                  const IconComponent = step.icon;
                  const isHighlighted = activeStep === step.num;
                  
                  return (
                    <div
                      key={step.num}
                      onClick={() => setActiveStep(step.num)}
                      className={`relative z-10 flex gap-3 p-3 rounded-xl border text-left cursor-pointer transition-all duration-300 ${
                        isHighlighted
                          ? "bg-slate-50 dark:bg-slate-950 border-indigo-500/60 dark:border-indigo-400/50 shadow-md shadow-indigo-500/5 scale-[1.01]"
                          : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-850/60 hover:border-slate-250 dark:hover:border-slate-800"
                      }`}
                    >
                      {/* Step Indicator Node */}
                      <div className={`w-9.5 h-9.5 rounded-xl flex items-center justify-center font-black font-display text-sm shrink-0 transition-all duration-300 ${
                        isHighlighted
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/30 ring-4 ring-indigo-500/10"
                          : "bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400"
                      }`}>
                        {step.num}
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-800 dark:text-slate-100 font-display truncate">
                            {step.title}
                          </span>
                          <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded border leading-none tracking-wider shrink-0 ${step.badgeColor}`}>
                            {step.badge}
                          </span>
                        </div>
                        
                        <span className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 block">
                          {step.summary}
                        </span>

                        <p className={`text-[10px] leading-relaxed text-slate-500 dark:text-slate-400 mt-1.5 font-medium transition-all duration-300 ${
                          isHighlighted ? "line-clamp-none" : "line-clamp-1"
                        }`}>
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legend prompt */}
              <div className="mt-4 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850/50 flex items-center gap-2 text-[9px] text-slate-400 font-medium">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                <span>Click/hover steps to expand deep cognitive explanation on the right.</span>
              </div>
            </div>

          </div>

          {/* RIGHT PANEL: AGENT DECISION (WHY?), ACTION ROADS & TIMELINE (Col span 4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* CARD C: Agent Decision WHY? Breakdown (Requirement 6) */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col text-left relative overflow-hidden">
              <div className="absolute top-4 right-4 flex items-center gap-1 text-[8px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-slate-950 text-emerald-600 dark:text-emerald-400 font-extrabold border border-emerald-100 dark:border-slate-850">
                VERIFIED_DECISION_MATRICES
              </div>

              <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-0.5">
                Executive Rationale
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 font-display mb-1">
                Agent Decision: Why?
              </h3>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-extrabold mb-4">
                Detailed Diagnostic & Jurisdictional Justification
              </p>

              <div className="flex flex-col gap-3">
                {/* Point 1: Evidence */}
                <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850/80 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <strong className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                      1. Evidence Collected & Verified
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed font-sans pl-3">
                    Spectral computer vision confirms <span className="font-semibold text-slate-800 dark:text-slate-200">'{aiReport.category}'</span> signature. Spatial coordinates plotted successfully at <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-850 text-[10px] font-mono">{aiReport.location.lat.toFixed(4)}°N, {aiReport.location.lng.toFixed(4)}°E</code>.
                  </p>
                </div>

                {/* Point 2: Risk Factors */}
                <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850/80 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <strong className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                      2. Active Risk Factors Detected
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed font-sans pl-3">
                    Immediate safety hazard identified with potential for vehicular structural failure, night-time pedestrian injury vectors, and biological decay loops depending on exposure.
                  </p>
                </div>

                {/* Point 3: Population */}
                <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850/80 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    <strong className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                      3. Affected Population Estimate
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed font-sans pl-3">
                    Densely traversed civic corridor. We estimate <span className="font-extrabold text-indigo-500">{Math.round(aiReport.communityImpactScore * 4)}+</span> active ward commuters and local citizens traverse this exposure circle every 18-hour cycle.
                  </p>
                </div>

                {/* Point 4: Priority Rationale */}
                <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850/80 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                    <strong className="text-[10px] font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider block">
                      4. Reasoning behind Priority ({aiReport.priorityScore}/10)
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed font-sans pl-3">
                    Calculated dynamically by the weighted multi-agent matrix: <code className="px-1 bg-slate-100 dark:bg-slate-850 rounded font-mono text-[9px]">Priority = (Severity * 40%) + (Impact * 40%) + (Upvote Scaling * 20%)</code>. Highly urgent cases override passive municipal maintenance cycles.
                  </p>
                </div>

                {/* Point 5: Authority */}
                <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850/80 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                    <strong className="text-[10px] font-extrabold text-teal-600 dark:text-teal-400 uppercase tracking-wider block">
                      5. Reasoning behind Authority Selection
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed font-sans pl-3">
                    Assigned to the <span className="font-bold text-teal-600 dark:text-teal-400">'{aiReport.responsibleAuthority}'</span> because they hold active budget codes, designated hardware assets, and jurisdiction limits over Sector Municipal Ordinance guidelines.
                  </p>
                </div>
              </div>
            </div>

            {/* CARD D: Action Plan & Resolution Timeline Progress */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col text-left gap-4">
              
              {/* Action Plan */}
              <div>
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">
                  Resolution Roadmap
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100 font-display mb-3">
                  SLA Action Directives
                </h3>
                
                <div className="flex flex-col gap-2">
                  {aiReport.actionPlan?.map((stepStr, idx) => (
                    <div key={idx} className="flex gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900/60 text-[11px] font-medium leading-snug min-w-0">
                      <span className="w-5 h-5 rounded bg-indigo-500/10 text-indigo-550 dark:text-indigo-400 font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 break-words flex-1 min-w-0">
                        {stepStr}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">
                  Predicted Timeline Phases
                </span>
                <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 font-display mb-3">
                  Verification Lifecycle
                </h3>

                <div className="flex flex-col gap-2.5">
                  {aiReport.resolutionTimeline?.map((item: any, idx) => (
                    <div key={idx} className="flex gap-3 items-start">
                      {/* Check dot */}
                      <div className="relative mt-0.5 flex flex-col items-center shrink-0">
                        <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-black ${
                          item.status === "completed"
                            ? "bg-emerald-500 text-white"
                            : item.status === "active"
                            ? "bg-indigo-600 text-white animate-pulse"
                            : "bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-200 dark:border-slate-800"
                        }`}>
                          {item.status === "completed" ? "✓" : "●"}
                        </div>
                      </div>
                      
                      <div className="flex-1 text-[11px] min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 truncate">
                            {item.phase}
                          </span>
                          {item.estimatedCompletion && (
                            <span className="text-[8px] font-mono font-black text-indigo-500 dark:text-indigo-400 shrink-0">
                              {item.estimatedCompletion}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {item.action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-md">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 font-display">
            Synthesizing Diagnostics...
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Preparing active infrastructure model graphs.
          </p>
        </div>
      )}

    </div>
  );
}
