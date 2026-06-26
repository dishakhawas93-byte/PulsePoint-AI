import React from "react";
import { Report } from "../types";
import { AlertCircle, CheckCircle2, TrendingUp, Users } from "lucide-react";

interface DashboardStatsProps {
  reports: Report[];
}

export default function DashboardStats({ reports }: DashboardStatsProps) {
  const total = reports.length;
  const resolved = reports.filter((r) => r.status === "Resolved").length;
  const inProgress = reports.filter((r) => r.status === "In Progress").length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const avgImpactScore =
    total > 0
      ? Math.round(reports.reduce((acc, r) => acc + r.communityImpactScore, 0) / total)
      : 0;

  const criticalIssues = reports.filter(
    (r) => (r.severity === "Critical" || r.severity === "High") && r.status !== "Resolved"
  ).length;

  return (
    <div id="dashboard-stats-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Total Reports Card */}
      <div
        id="stat-card-total"
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:border-slate-350 dark:hover:border-slate-700 hover:shadow-md"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-display">
              Total Reports
            </p>
            <h3 className="text-3xl font-extrabold mt-1 text-slate-800 dark:text-slate-100 font-display">
              {total}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-emerald-600">{inProgress}</span> In Progress
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="font-semibold text-amber-650">{total - resolved - inProgress}</span> Pending
        </div>
      </div>

      {/* Resolution Rate Card */}
      <div
        id="stat-card-resolution"
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:border-slate-350 dark:hover:border-slate-700 hover:shadow-md"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-display">
              Resolution Rate
            </p>
            <h3 className="text-3xl font-extrabold mt-1 text-slate-800 dark:text-slate-100 font-display">
              {resolutionRate}%
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
          <div
            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${resolutionRate}%` }}
          />
        </div>
      </div>

      {/* Average Community Impact Score */}
      <div
        id="stat-card-impact"
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:border-slate-350 dark:hover:border-slate-700 hover:shadow-md"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-display">
              Avg Impact Index
            </p>
            <h3 className="text-3xl font-extrabold mt-1 text-slate-800 dark:text-slate-100 font-display">
              {avgImpactScore}
              <span className="text-xs font-normal text-slate-500 font-sans">/100</span>
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Target is &lt;30 for safety standard</span>
        </div>
      </div>

      {/* Critical active issues */}
      <div
        id="stat-card-critical"
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:border-slate-350 dark:hover:border-slate-700 hover:shadow-md"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-display">
              Active Hazards
            </p>
            <h3 className="text-3xl font-extrabold mt-1 text-red-600 dark:text-red-400 font-display">
              {criticalIssues}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-display">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>High/Critical pending response</span>
        </div>
      </div>
    </div>
  );
}
