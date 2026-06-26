import React from "react";
import { Report, IssueStatus } from "../types";
import { enrichReportWithAI } from "../utils/aiReasoning";
import {
  MapPin,
  Clock,
  ThumbsUp,
  MessageSquare,
  AlertTriangle,
  Building,
  CheckCircle,
  Eye,
  Trash2,
  ChevronDown,
  Sparkles,
  Zap,
  TrendingUp,
  Cpu
} from "lucide-react";

interface ReportCardProps {
  key?: string | number;
  report: Report;
  onViewDetails: (report: Report) => any;
  onUpvote: (id: string) => any;
  onStatusChange: (id: string, status: IssueStatus) => any;
  onDelete?: (id: string) => any;
}

export default function ReportCard({
  report,
  onViewDetails,
  onUpvote,
  onStatusChange,
  onDelete
}: ReportCardProps) {
  const aiReport = enrichReportWithAI(report);
  const [isConfirmingDelete, setIsConfirmingDelete] = React.useState(false);

  React.useEffect(() => {
    if (isConfirmingDelete) {
      const timer = setTimeout(() => setIsConfirmingDelete(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isConfirmingDelete]);

  // Color styling helpers
  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case "Critical":
        return "bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900";
      case "High":
        return "bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900";
      case "Medium":
        return "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900";
      default:
        return "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900";
    }
  };

  const getStatusBadge = (status: IssueStatus) => {
    switch (status) {
      case "Resolved":
        return "bg-emerald-500 text-white";
      case "In Progress":
        return "bg-blue-600 text-white";
      default:
        return "bg-slate-400 dark:bg-slate-600 text-white";
    }
  };

  const getPriorityColor = (score: number) => {
    if (score >= 8) return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30";
    if (score >= 5) return "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30";
    return "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30";
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div
      id={`report-card-${report.id}`}
      className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300"
    >
      {/* Visual Header image with badges */}
      <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <img
          src={report.imageUrl}
          alt={report.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          onError={(e) => {
            // Unsplash placeholder fallback if any asset fails to load
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1599740831146-80a6b7bd06c8?auto=format&fit=crop&w=800&q=80";
          }}
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[85%]">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${getSeverityBadge(report.severity)}`}>
            {aiReport.riskLevel}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-slate-900/85 backdrop-blur-sm text-white`}>
            {report.category}
          </span>
        </div>

        {/* Floating Confirming Delete Button on Top Right (Iframe Safe) */}
        {onDelete && (
          <button
            id={`delete-btn-${report.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (isConfirmingDelete) {
                onDelete(report.id);
                setIsConfirmingDelete(false);
              } else {
                setIsConfirmingDelete(true);
              }
            }}
            className={`absolute top-3 right-3 p-2 rounded-full shadow-md backdrop-blur-sm transition-all cursor-pointer z-10 flex items-center gap-1 ${
              isConfirmingDelete
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
            }`}
            title={isConfirmingDelete ? "Click again to confirm delete" : "Remove report"}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isConfirmingDelete && (
              <span className="text-[9px] font-extrabold pr-0.5 animate-pulse uppercase tracking-wider">
                Delete?
              </span>
            )}
          </button>
        )}

        {/* Upvotes overlay on bottom right */}
        <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1 border border-slate-200/40">
          <ThumbsUp className="w-3.5 h-3.5 text-indigo-500" />
          <span>{report.upvotes} Community Upvotes</span>
        </div>
      </div>

      {/* Main Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Card Title & Meta Info */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <h4 className="font-display font-bold text-lg leading-snug text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-1">
              {report.title}
            </h4>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase shrink-0 ${getStatusBadge(report.status)}`}>
              {report.status}
            </span>
          </div>

          {/* Location Address */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate" title={report.location.address}>
              {report.location.address}
            </span>
          </div>

          {/* Impact & Priority Score meters */}
          <div className="grid grid-cols-2 gap-3 mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900">
            {/* Priority Score */}
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide font-display">
                Priority Index
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${getPriorityColor(report.priorityScore)}`}>
                  {report.priorityScore}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {report.priorityScore >= 8 ? "Extreme" : report.priorityScore >= 5 ? "Elevated" : "Standard"}
                </span>
              </div>
            </div>

            {/* Community Impact Score */}
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide font-display">
                Impact Score
              </span>
              <div className="flex flex-col mt-1">
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-black text-blue-600 dark:text-blue-400 font-display">
                    {report.communityImpactScore}
                  </span>
                  <span className="text-[10px] text-slate-400">/100</span>
                </div>
                {/* Micro progress bar for impact score */}
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1 rounded-full"
                    style={{ width: `${report.communityImpactScore}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* AI Sentinel Advanced Metrics Ribbon */}
          <div className="grid grid-cols-3 gap-2 mb-4 p-2.5 rounded-xl bg-slate-900 text-slate-100 border border-slate-850 text-center select-none shadow-inner">
            {/* AI Confidence */}
            <div className="flex flex-col items-center justify-center">
              <span className="text-[8px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-0.5 justify-center leading-none">
                <Sparkles className="w-2.5 h-2.5 text-blue-400" /> AI Conf.
              </span>
              <span className="font-black text-[11px] text-blue-300 mt-1 leading-none">
                {aiReport.aiConfidenceScore}%
              </span>
            </div>
            
            {/* Probability */}
            <div className="flex flex-col items-center justify-center border-x border-slate-800">
              <span className="text-[8px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-0.5 justify-center leading-none">
                <Zap className="w-2.5 h-2.5 text-amber-400" /> Resol. Prob
              </span>
              <span className="font-black text-[11px] text-amber-300 mt-1 leading-none">
                {aiReport.resolutionProbability}%
              </span>
            </div>

            {/* Resolution Time */}
            <div className="flex flex-col items-center justify-center">
              <span className="text-[8px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-0.5 justify-center leading-none">
                <Clock className="w-2.5 h-2.5 text-emerald-400" /> Est. Time
              </span>
              <span className="font-black text-[11px] text-emerald-300 mt-1 leading-none truncate max-w-full">
                {aiReport.estimatedResolutionTime}
              </span>
            </div>
          </div>

          {/* Description & Explain "Why?" Trigger */}
          <div className="mb-3 flex items-center justify-between gap-3 text-left">
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed flex-1">
              {report.description}
            </p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(report);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-indigo-250 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-[10px] font-black uppercase tracking-wider hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-all cursor-pointer shrink-0"
              title="Click to view full AI decision explanation (Why?)"
            >
              Why?
            </button>
          </div>

          {/* Recommended Directive Action (Judge-Friendly UX) */}
          <div className="mb-4 p-2.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/15 border border-blue-100/40 dark:border-blue-900/20 text-left text-[11px] leading-tight overflow-hidden break-words">
            <span className="text-[8px] font-extrabold uppercase text-blue-600 dark:text-blue-400 tracking-wider block mb-1">
              Recommended AI Action Directive
            </span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 break-words">
              {report.actionPlan && report.actionPlan.length > 0
                ? report.actionPlan[0]
                : "Autonomous barricading & priority engineer dispatch requested."}
            </p>
          </div>
        </div>

        {/* Footer Area with interactions & actions */}
        <div>
          {/* Authority Cell */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-4 pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate font-medium text-slate-600 dark:text-slate-300">
              {report.responsibleAuthority}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {/* Left Actions: Upvote and Comment stats */}
            <div className="flex items-center gap-1.5">
              <button
                id={`upvote-btn-${report.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpvote(report.id);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                title="Upvote to raise civic pressure"
              >
                <ThumbsUp className="w-4 h-4" />
                <span className="text-xs font-bold">{report.upvotes}</span>
              </button>

              <button
                id={`comment-btn-${report.id}`}
                onClick={() => onViewDetails(report)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span className="text-xs font-bold">{report.comments.length}</span>
              </button>
            </div>

            {/* Status change and Action buttons */}
            <div className="flex items-center gap-1">
              {/* Civic Authority Action Simulator Dropdown */}
              <div className="relative group/status">
                <button
                  id={`status-dropdown-${report.id}`}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                  title="Simulate Municipal Resolution Update"
                >
                  <span>Resolve</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                <div className="absolute right-0 bottom-full mb-1 w-28 hidden group-hover/status:flex flex-col bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-20 py-1 overflow-hidden">
                  <button
                    onClick={() => onStatusChange(report.id, "Reported")}
                    className="px-3 py-1.5 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    Reported
                  </button>
                  <button
                    onClick={() => onStatusChange(report.id, "In Progress")}
                    className="px-3 py-1.5 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    In Progress
                  </button>
                  <button
                    onClick={() => onStatusChange(report.id, "Resolved")}
                    className="px-3 py-1.5 text-left text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
                  >
                    Resolved
                  </button>
                </div>
              </div>

              {/* View Full Report Details Button */}
              <button
                id={`view-details-${report.id}`}
                onClick={() => onViewDetails(report)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm hover:shadow transition-all cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Plans</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
