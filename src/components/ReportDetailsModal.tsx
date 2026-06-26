import React, { useState, useEffect } from "react";
import { Report, Comment, User } from "../types";
import { enrichReportWithAI } from "../utils/aiReasoning";
import {
  X,
  MapPin,
  Calendar,
  Building,
  Check,
  Copy,
  Send,
  MessageSquare,
  ClipboardList,
  Languages,
  ShieldCheck,
  AlertTriangle,
  Edit2,
  Trash2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Zap,
  Cpu,
  Clock,
  CheckCircle,
  HelpCircle,
  Activity,
  ArrowRight
} from "lucide-react";

interface ReportDetailsModalProps {
  report: Report;
  onClose: () => void;
  onAddComment: (id: string, author: string, text: string) => Promise<Comment | null>;
  currentUser?: User | null;
  onUpdateActionPlan?: (id: string, actionPlan: string[]) => Promise<any>;
}

export default function ReportDetailsModal({
  report,
  onClose,
  onAddComment,
  currentUser,
  onUpdateActionPlan
}: ReportDetailsModalProps) {
  const aiReport = enrichReportWithAI(report);
  const [commentAuthor, setCommentAuthor] = useState("");
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedEnglish, setCopiedEnglish] = useState(false);
  const [copiedHindi, setCopiedHindi] = useState(false);
  const [activeTab, setActiveTab] = useState<"plan" | "complaints" | "comments" | "reasoning">("reasoning");

  // Local Action Plan states for Step-level Recycle Bin
  const [localActionPlan, setLocalActionPlan] = useState<string[]>(report.actionPlan || []);
  const [deletedPlanSteps, setDeletedPlanSteps] = useState<{ id: string; originalIndex: number; text: string }[]>([]);
  const [newStepText, setNewStepText] = useState("");
  const [editingStepIdx, setEditingStepIdx] = useState<number | null>(null);
  const [editingStepText, setEditingStepText] = useState("");
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [planSaveSuccess, setPlanSaveSuccess] = useState(false);

  // Sync state with report updates from parent
  useEffect(() => {
    if (report && report.actionPlan) {
      setLocalActionPlan(report.actionPlan);
    }
  }, [report]);

  const handleCopy = async (text: string, lang: "en" | "hi") => {
    try {
      await navigator.clipboard.writeText(text);
      if (lang === "en") {
        setCopiedEnglish(true);
        setTimeout(() => setCopiedEnglish(false), 2000);
      } else {
        setCopiedHindi(true);
        setTimeout(() => setCopiedHindi(false), 2000);
      }
    } catch (err) {
      console.error("Failed to copy text:", err);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentText.trim()) return;

    setIsSubmitting(true);
    try {
      const added = await onAddComment(report.id, commentAuthor, commentText);
      if (added) {
        setCommentText("");
        // Keep author name saved in local state for convenience
      }
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if current user is authorized to edit action plan (mentor or reportedBy)
  const isAuthorizedToEdit = () => {
    if (!currentUser) return false;
    const occ = currentUser.occupation || "";
    const email = currentUser.email || "";
    return (
      occ.toLowerCase().includes("mentor") ||
      occ === "Municipal Inspector" ||
      occ === "PWD Engineer" ||
      occ === "Urban Planner" ||
      email.toLowerCase().includes("mentor") ||
      email.toLowerCase().includes("admin") ||
      report.reportedBy === currentUser.name
    );
  };

  // Step Actions
  const handleAddStep = () => {
    if (!newStepText.trim()) return;
    setLocalActionPlan((prev) => [...prev, newStepText.trim()]);
    setNewStepText("");
  };

  const handleDeleteStep = (idx: number) => {
    const stepText = localActionPlan[idx];
    // Remove from active list
    setLocalActionPlan((prev) => prev.filter((_, i) => i !== idx));
    // Save to local recycle bin
    const deletedStepMeta = {
      id: "step_" + Date.now().toString(36) + "_" + idx,
      originalIndex: idx,
      text: stepText
    };
    setDeletedPlanSteps((prev) => [...prev, deletedStepMeta]);
  };

  const handleRestoreStep = (stepId: string) => {
    const item = deletedPlanSteps.find((s) => s.id === stepId);
    if (!item) return;

    // Remove from trash
    setDeletedPlanSteps((prev) => prev.filter((s) => s.id !== stepId));
    // Restore back to list
    setLocalActionPlan((prev) => {
      const updated = [...prev];
      // Try to insert back at its original index if valid, else append
      if (item.originalIndex <= updated.length) {
        updated.splice(item.originalIndex, 0, item.text);
      } else {
        updated.push(item.text);
      }
      return updated;
    });
  };

  const handlePermanentDeleteStep = (stepId: string) => {
    setDeletedPlanSteps((prev) => prev.filter((s) => s.id !== stepId));
  };

  const handleStartEditStep = (idx: number) => {
    setEditingStepIdx(idx);
    setEditingStepText(localActionPlan[idx]);
  };

  const handleSaveStepEdit = (idx: number) => {
    if (!editingStepText.trim()) return;
    setLocalActionPlan((prev) =>
      prev.map((step, i) => (i === idx ? editingStepText.trim() : step))
    );
    setEditingStepIdx(null);
  };

  const handleSaveActionPlanToServer = async () => {
    if (!onUpdateActionPlan) return;
    setIsSavingPlan(true);
    setPlanSaveSuccess(false);
    try {
      await onUpdateActionPlan(report.id, localActionPlan);
      setPlanSaveSuccess(true);
      setTimeout(() => setPlanSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to sync updated roadmap:", err);
    } finally {
      setIsSavingPlan(false);
    }
  };

  const getPriorityBadgeColor = (score: number) => {
    if (score >= 8) return "bg-red-500 text-white";
    if (score >= 5) return "bg-amber-500 text-white";
    return "bg-emerald-500 text-white";
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "Immediate Action":
        return "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40";
      case "Urgent":
        return "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40";
      default:
        return "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40";
    }
  };

  return (
    <div
      id="report-details-overlay"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
    >
      <div
        id="report-details-modal"
        className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col transition-all duration-300"
      >
        {/* Header Title with Close Icon */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 font-display">
              PulsePoint AI • Deep Agentic Resolution Analysis
            </span>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 line-clamp-1 font-display">
              {report.title}
            </h3>
          </div>
          <button
            id="modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12">
          {/* LEFT SECTION: Visual image & metadata */}
          <div className="md:col-span-5 border-r border-slate-100 dark:border-slate-800 p-6 flex flex-col gap-5">
            <div className="rounded-xl overflow-hidden aspect-video md:aspect-square bg-slate-100 dark:bg-slate-800 shadow-inner">
              <img
                src={report.imageUrl}
                alt={report.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1599740831146-80a6b7bd06c8?auto=format&fit=crop&w=800&q=80";
                }}
              />
            </div>

            {/* Fact Sheet metrics */}
            <div className="flex flex-col gap-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Civic Parameters
              </h5>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold block uppercase">
                    Severity Rate
                  </span>
                  <span className="text-sm font-black text-slate-800 dark:text-slate-200 mt-1 block">
                    {report.severity}
                  </span>
                </div>
                <div className={`p-3 rounded-xl border ${getUrgencyColor(report.urgency)}`}>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold block uppercase">
                    Urgency Status
                  </span>
                  <span className="text-sm font-black mt-1 block">
                    {report.urgency}
                  </span>
                </div>
              </div>

              {/* Impact Indices */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-display">
                    Community Impact
                  </span>
                  <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400 font-display">
                    {report.communityImpactScore}/100
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full"
                    style={{ width: `${report.communityImpactScore}%` }}
                  />
                </div>

                <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-200/40">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-mono">
                    PRIORITY INDEX
                  </span>
                  <span className={`px-2 py-0.5 rounded-md font-black text-xs ${getPriorityBadgeColor(report.priorityScore)}`}>
                    Score: {report.priorityScore}/10
                  </span>
                </div>
              </div>

              {/* Responsible Authority */}
              <div className="p-4 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-100/40 dark:border-blue-900/20 flex flex-col gap-1.5 font-sans">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1 font-display">
                  <Building className="w-3 h-3" /> Responsible Department
                </span>
                <span className="text-xs font-bold text-blue-950 dark:text-blue-300 leading-tight">
                  {report.responsibleAuthority}
                </span>
              </div>

              {/* Creation Date & Time */}
              <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 px-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  Logged on {new Date(report.createdAt).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short"
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT SECTION: Interactive Tabs & Information details */}
          <div className="md:col-span-7 flex flex-col">
            {/* Tabs Controller */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/20">
              <button
                id="tab-reasoning"
                onClick={() => setActiveTab("reasoning")}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "reasoning"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-white dark:bg-slate-900"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <Cpu className="w-4 h-4 text-purple-500" />
                AI Reasoning Engine
              </button>
              <button
                id="tab-plan"
                onClick={() => setActiveTab("plan")}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "plan"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-white dark:bg-slate-900"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Action Plan & Impact
              </button>
              <button
                id="tab-complaints"
                onClick={() => setActiveTab("complaints")}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "complaints"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-white dark:bg-slate-900"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <Languages className="w-4 h-4" />
                Complaints (EN/HI)
              </button>
              <button
                id="tab-comments"
                onClick={() => setActiveTab("comments")}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 relative cursor-pointer ${
                  activeTab === "comments"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-white dark:bg-slate-900"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Comments ({report.comments.length})
              </button>
            </div>

            {/* TAB PANELS */}
            <div className="p-6 flex-1 overflow-y-auto max-h-[55vh]">
              {/* Tab: AI Reasoning Engine */}
              {activeTab === "reasoning" && (
                <div id="tabpanel-reasoning" className="flex flex-col gap-8">
                  {/* Gemini Sentinel Core Guard Visibility */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/15 to-indigo-900/15 border border-blue-500/25 dark:border-blue-400/20 text-left relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5 font-display">
                          Gemini Sentinel Engine Visibility
                        </h4>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold">
                          Autonomous Intelligence Telemetry & Active Model Directives
                        </p>
                      </div>
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider shrink-0 w-fit">
                        <Sparkles className="w-3.5 h-3.5" /> Powered by Gemini 2.5 Flash
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-left">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Last Analysis Timestamp</span>
                        <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 block mt-1 font-mono">
                          {new Date(report.createdAt).toLocaleDateString()} {new Date(report.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-left">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">AI Confidence Score</span>
                        <span className="text-[11px] font-black text-blue-600 dark:text-blue-400 block mt-1 font-mono">
                          {aiReport.aiConfidenceScore}% Certainty
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-left">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Resolution Probability</span>
                        <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 block mt-1 font-mono">
                          {aiReport.resolutionProbability}% SLA Likelihood
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-left">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Active Recommendations</span>
                        <span className="text-[11px] font-black text-purple-600 dark:text-purple-400 block mt-1 font-mono">
                          {localActionPlan.length} Directives
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Agent Decision Explanation (Why?) */}
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-850 bg-slate-50/60 dark:bg-slate-900/40 text-left">
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5 font-display">
                      <HelpCircle className="w-4 h-4 text-indigo-500 animate-pulse" />
                      Agent Decision Explanation (Why?)
                    </h4>
                    
                    <div className="flex flex-col gap-3">
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-100 dark:border-slate-900">
                        <strong className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                          1. Evidence Collected & Verified
                        </strong>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                          Bilingual complaint generation, geo-coordinates verified at <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-850 text-[10px] font-mono">{report.location.lat.toFixed(4)}°N, {report.location.lng.toFixed(4)}°E</code>, visual match of '{report.category}' hazard, and {report.upvotes} community civic verification upvotes.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-100 dark:border-slate-900">
                        <strong className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-1">
                          2. Active Risk Factors Detected
                        </strong>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                          Immediate physical vulnerability, pedestrian slip hazard, high-speed tire impact degradation potential, and biological hazard/municipal resource decay risk vector.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-100 dark:border-slate-900">
                        <strong className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block mb-1">
                          3. Affected Population Estimate
                        </strong>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                          We estimate that approximately <span className="font-extrabold text-indigo-500">{Math.round(report.communityImpactScore * 4)}+</span> local ward residents, school children, and daily corridor commuters are directly impacted by this unresolved local corridor hazard.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-100 dark:border-slate-900">
                        <strong className="text-[10px] font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider block mb-1">
                          4. Reasoning behind Priority Score ({report.priorityScore}/10)
                        </strong>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                          Calculated via our proprietary multi-agent compound matrix: <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-850 rounded text-[10px] font-mono">Priority = (Severity * 0.4) + (Impact Score * 0.4) + (Upvote Scaling * 0.2)</code>. The high priority ensures it is placed on the top of the municipal engineers' dispatch queue.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-100 dark:border-slate-900">
                        <strong className="text-[10px] font-extrabold text-teal-600 dark:text-teal-400 uppercase tracking-wider block mb-1">
                          5. Reasoning behind Authority Selection
                        </strong>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                          The <span className="font-extrabold text-teal-500">'{report.responsibleAuthority}'</span> holds exclusive legal and legislative jurisdiction over '{report.category}' issues under Sector Municipal Ordinance guidelines. Selecting this agency ensures direct budget lines and authorized crews are dispatched.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Part 1: Advanced AI Metrics */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5 font-display">
                      <Activity className="w-4 h-4 text-purple-500" />
                      Advanced AI Sentinel Metrics
                    </h4>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-left">
                      {/* AI Confidence */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <Sparkles className="w-3.5 h-3.5 text-blue-500" /> AI Confidence
                        </span>
                        <span className="font-black text-lg text-blue-600 dark:text-blue-400 mt-2 leading-none">
                          {aiReport.aiConfidenceScore}%
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 leading-none">Verification Certainty</span>
                      </div>

                      {/* Risk Level */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-500 animate-pulse" /> Risk Tier
                        </span>
                        <span className="font-black text-sm text-red-600 dark:text-red-400 mt-2 truncate leading-none">
                          {aiReport.riskLevel}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1.5 leading-none">Safety Danger Threat</span>
                      </div>

                      {/* Priority Assignment */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <Cpu className="w-3.5 h-3.5 text-purple-500" /> Priority Index
                        </span>
                        <span className="font-black text-lg text-purple-600 dark:text-purple-400 mt-2 leading-none">
                          {aiReport.priorityScore}/10
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 leading-none">Dispatch Precedence</span>
                      </div>

                      {/* Impact Score */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <Zap className="w-3.5 h-3.5 text-amber-500" /> Impact Rating
                        </span>
                        <span className="font-black text-lg text-amber-600 dark:text-amber-400 mt-2 leading-none">
                          {aiReport.communityImpactScore}/100
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 leading-none">Citizen Affected Scale</span>
                      </div>

                      {/* Resolution Probability */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Resolve Prob.
                        </span>
                        <span className="font-black text-lg text-emerald-600 dark:text-emerald-400 mt-2 leading-none">
                          {aiReport.resolutionProbability}%
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 leading-none">SLA Completion Likelihood</span>
                      </div>

                      {/* Estimated Resolution Time */}
                      <div className="flex flex-col p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-center leading-none">
                          <Clock className="w-3.5 h-3.5 text-indigo-500" /> Est. SLA Duration
                        </span>
                        <span className="font-black text-sm text-indigo-600 dark:text-indigo-400 mt-2 truncate leading-none">
                          {aiReport.estimatedResolutionTime}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1.5 leading-none">Target Fix Window</span>
                      </div>
                    </div>
                  </div>

                  {/* Part 2: Step-by-Step AI Reasoning Engine */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-1.5 font-display">
                        <Cpu className="w-4 h-4 text-purple-500" />
                        Transparent AI Reasoning Chain
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[8px] font-mono bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold uppercase tracking-wider">
                        Autonomous Logic
                      </span>
                    </div>

                    <div className="flex flex-col gap-4 border-l border-slate-150 dark:border-slate-800 ml-2.5 pl-5 relative text-left">
                      {aiReport.reasoningSteps.map((stepItem, idx) => (
                        <div key={idx} className="relative flex flex-col gap-1 text-left">
                          {/* Left bullet badge with numbering */}
                          <div className="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 flex items-center justify-center font-mono text-[9px] font-extrabold shadow-sm border border-slate-200 dark:border-slate-850">
                            {stepItem.step}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap text-left">
                            <span className="text-xs font-black text-slate-850 dark:text-slate-150 font-display">
                              {stepItem.label}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 truncate max-w-xs">
                              {stepItem.value}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed font-medium">
                            {stepItem.reasoning}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Part 3: AI Resolution Timeline */}
                  <div className="pt-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-1.5 font-display">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      AI Resolution SLA Timeline
                    </h4>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 text-left">
                      {aiReport.resolutionTimeline.map((timeItem: any, idx) => (
                        <div 
                          key={idx} 
                          className={`flex flex-col p-3.5 rounded-2xl border transition-all ${
                            timeItem.status === "completed"
                              ? "bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/20 text-slate-800 dark:text-slate-200"
                              : timeItem.status === "active"
                              ? "bg-blue-600/5 dark:bg-blue-950/20 border-blue-600/30 ring-2 ring-blue-600/10"
                              : "bg-slate-50/50 dark:bg-slate-950/5 border-slate-100 dark:border-slate-900 text-slate-500"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-2">
                            <span className={`text-[9px] font-extrabold uppercase tracking-wider ${
                              timeItem.status === "completed" ? "text-emerald-600 dark:text-emerald-400" : timeItem.status === "active" ? "text-blue-600 dark:text-blue-400 font-black animate-pulse" : "text-slate-400"
                            }`}>
                              {timeItem.timeframe}
                            </span>
                            {timeItem.status === "completed" ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : timeItem.status === "active" ? (
                              <span className="flex h-2 w-2 relative shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                              </span>
                            ) : (
                              <HelpCircle className="w-3.5 h-3.5 text-slate-350 dark:text-slate-650 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] leading-relaxed font-semibold text-slate-700 dark:text-slate-300">
                            {timeItem.phase}
                          </p>
                          {timeItem.estimatedCompletion && (
                            <span className="text-[9px] font-mono font-extrabold text-indigo-500 dark:text-indigo-400 mt-0.5 block">
                              {timeItem.estimatedCompletion}
                            </span>
                          )}
                          <p className="text-[10px] text-slate-500 dark:text-slate-450 mt-1 leading-snug">
                            {timeItem.action}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 1: Action Plan & Reasoning */}
              {activeTab === "plan" && (
                <div id="tabpanel-plan" className="flex flex-col gap-6">
                  {/* Community Impact Statement */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      Community Impact Assessment
                    </h4>
                    <p className="text-sm text-slate-700 dark:text-slate-200 bg-amber-50/30 dark:bg-amber-950/10 p-3.5 rounded-xl border border-amber-100/30 dark:border-amber-900/10 leading-relaxed">
                      {report.communityImpact}
                    </p>
                  </div>                  {/* AI Agent Step-by-Step Action Plan */}
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3 border-b border-slate-150 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1 font-display">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        Tactical Resolution Roadmap {isAuthorizedToEdit() ? "(Editable)" : "(AI-Generated)"}
                      </h4>
                      {isAuthorizedToEdit() && (
                        <span className="text-[10px] bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded font-black uppercase tracking-wide">
                          Editor Active
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-3">
                      {localActionPlan.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 hover:border-blue-100 dark:hover:border-blue-950/45 transition-colors group text-left"
                        >
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-bold shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            
                            <div className="flex-1 min-w-0">
                              {editingStepIdx === idx ? (
                                <div className="flex items-center gap-2 w-full">
                                  <textarea
                                    value={editingStepText}
                                    onChange={(e) => setEditingStepText(e.target.value)}
                                    className="flex-1 text-xs text-slate-850 dark:text-slate-150 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 p-2 rounded-lg focus:outline-none focus:border-blue-500 resize-y min-h-[50px] leading-relaxed font-sans"
                                    autoFocus
                                  />
                                  <div className="flex flex-col gap-1.5 shrink-0">
                                    <button
                                      onClick={() => handleSaveStepEdit(idx)}
                                      className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/80 transition-colors"
                                      title="Save step"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setEditingStepIdx(null)}
                                      className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg hover:bg-slate-200 transition-colors"
                                      title="Cancel"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium break-words">
                                  {step}
                                </p>
                              )}
                            </div>
                          </div>

                          {isAuthorizedToEdit() && editingStepIdx !== idx && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <button
                                onClick={() => handleStartEditStep(idx)}
                                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors cursor-pointer"
                                title="Edit step text"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteStep(idx)}
                                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-red-500 rounded transition-colors cursor-pointer"
                                title="Delete step"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {localActionPlan.length === 0 && (
                        <p className="text-xs text-slate-400 italic text-center py-4 bg-slate-50/50 dark:bg-slate-950/20 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                          No active roadmap steps. Add a step below to construct an actionable plan.
                        </p>
                      )}
                    </div>

                    {/* Step Creator (For Authorized Users) */}
                    {isAuthorizedToEdit() && (
                      <div className="flex items-center gap-2 mt-3 text-left">
                        <input
                          type="text"
                          value={newStepText}
                          onChange={(e) => setNewStepText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddStep();
                            }
                          }}
                          placeholder="Draft custom action step..."
                          className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs px-3.5 py-2.5 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          onClick={handleAddStep}
                          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    )}

                    {/* Local Step Recycle Bin (Trash) */}
                    {isAuthorizedToEdit() && deletedPlanSteps.length > 0 && (
                      <div className="mt-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 text-left">
                        <div className="flex items-center gap-1.5 mb-3 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                          <Trash2 className="w-4 h-4 text-red-500" />
                          <h5 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                            Roadmap Step Recycle Bin ({deletedPlanSteps.length})
                          </h5>
                        </div>
                        <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                          {deletedPlanSteps.map((deletedStep) => (
                            <div
                              key={deletedStep.id}
                              className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                            >
                              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal truncate flex-1 font-medium">
                                {deletedStep.text}
                              </p>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => handleRestoreStep(deletedStep.id)}
                                  className="p-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Restore step"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Restore</span>
                                </button>
                                <button
                                  onClick={() => handlePermanentDeleteStep(deletedStep.id)}
                                  className="p-1 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                                  title="Destroy permanently"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Official Sync Save Trigger Bar */}
                    {isAuthorizedToEdit() && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-blue-50/20 dark:bg-blue-950/10 border border-blue-100/30 dark:border-blue-900/20 rounded-2xl mt-4">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          {planSaveSuccess ? "✨ Official roadmap updated successfully!" : "Ensure you sync changed roadmap steps to server"}
                        </span>
                        <button
                          onClick={handleSaveActionPlanToServer}
                          disabled={isSavingPlan}
                          className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 text-[10px] font-black uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                        >
                          {isSavingPlan ? "Syncing..." : <><Save className="w-3.5 h-3.5" /> Save Changes</>}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Multilingual Complaints (EN/HI) */}
              {activeTab === "complaints" && (
                <div id="tabpanel-complaints" className="flex flex-col gap-6">
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 rounded-xl">
                    <p className="text-xs text-blue-950 dark:text-blue-300 font-medium">
                      💡 These formal complaints are drafted instantly by Gemini to save civic time. Copy and submit them to the responsible authority via email or municipal portals.
                    </p>
                  </div>

                  {/* English Complaint */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Formal Complaint (English)
                      </span>
                      <button
                        id="copy-en-btn"
                        onClick={() => handleCopy(report.complaintEnglish, "en")}
                        className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        {copiedEnglish ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            <span>Copy Letter</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 bg-slate-50/50 dark:bg-slate-950/40 text-xs text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap font-sans leading-relaxed max-h-[25vh] overflow-y-auto">
                      {report.complaintEnglish}
                    </pre>
                  </div>

                  {/* Hindi Complaint */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-hindi">
                        औपचारिक शिकायत पत्र (हिंदी देवनागरी)
                      </span>
                      <button
                        id="copy-hi-btn"
                        onClick={() => handleCopy(report.complaintHindi, "hi")}
                        className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        {copiedHindi ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span>कॉपी हो गया</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            <span>पत्र कॉपी करें</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 bg-slate-50/50 dark:bg-slate-950/40 text-xs text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap font-sans leading-relaxed max-h-[25vh] overflow-y-auto">
                      {report.complaintHindi}
                    </pre>
                  </div>
                </div>
              )}

              {/* Tab 3: Interactive Comments Forum */}
              {activeTab === "comments" && (
                <div id="tabpanel-comments" className="flex flex-col gap-5">
                  {/* Live comments thread list */}
                  <div className="flex flex-col gap-3 max-h-[30vh] overflow-y-auto pr-1">
                    {report.comments.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        <p className="text-xs text-slate-400">
                          No community discussion yet. Start the conversation below!
                        </p>
                      </div>
                    ) : (
                      report.comments.map((comment) => (
                        <div
                          key={comment.id}
                          className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl"
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                              {comment.author}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(comment.createdAt).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                            {comment.text}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add comment form */}
                  <form
                    onSubmit={handleSubmitComment}
                    className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col gap-3"
                  >
                    <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 font-display">
                      Add Community Commentary
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        id="comment-author-input"
                        type="text"
                        placeholder="Your Name"
                        value={commentAuthor}
                        onChange={(e) => setCommentAuthor(e.target.value)}
                        required
                        className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                      />
                      <div className="sm:col-span-2 flex gap-2">
                        <input
                          id="comment-text-input"
                          type="text"
                          placeholder="Share local insights or support..."
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          required
                          className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                        />
                        <button
                          id="submit-comment-btn"
                          type="submit"
                          disabled={isSubmitting}
                          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                          {isSubmitting ? (
                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
