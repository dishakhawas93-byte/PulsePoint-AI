import React, { useEffect, useState, useCallback } from "react";
import { Report, Comment, IssueStatus, Severity, User } from "./types";
import ThemeToggle from "./components/ThemeToggle";
import DashboardStats from "./components/DashboardStats";
import ReportCard from "./components/ReportCard";
import NewReportModal from "./components/NewReportModal";
import ReportDetailsModal from "./components/ReportDetailsModal";
import AuthScreen from "./components/AuthScreen";
import WardMapPanel from "./components/WardMapPanel";
import PulsePointAgentPanel from "./components/PulsePointAgentPanel";
import JudgeDashboard from "./components/JudgeDashboard";
import {
  Activity,
  Plus,
  Search,
  SlidersHorizontal,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Building2,
  Trash2,
  Filter,
  CheckCircle2,
  Home,
  User as UserIcon,
  LogOut,
  MapPin,
  Calendar,
  Award,
  ChevronRight,
  Globe,
  Loader2,
  RotateCcw
} from "lucide-react";

export default function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletedReports, setDeletedReports] = useState<Report[]>([]);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem("pulsepoint_user");
      return stored ? JSON.parse(stored) : null;
    } catch (_) {
      return null;
    }
  });

  // Navigation tab: 'home' | 'search' | 'new-report' | 'account' | 'recycle-bin'
  const [activeTab, setActiveTab] = useState<"home" | "search" | "new-report" | "account" | "recycle-bin">("home");

  // Splash Screen State
  const [showSplashScreen, setShowSplashScreen] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplashScreen(false);
    }, 2800); // 2.8 seconds (within the 2-3 seconds user specification)
    return () => clearTimeout(timer);
  }, []);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSeverity, setSelectedSeverity] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Modal States
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [selectedReportForDetails, setSelectedReportForDetails] = useState<Report | null>(null);

  // Presentation Mode state
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [isSeedingPresentation, setIsSeedingPresentation] = useState(false);

  // Helper to determine if the logged in user is a mentor/authority
  const isUserMentor = (user: any) => {
    if (!user) return false;
    const occ = user.occupation || "";
    const email = user.email || "";
    return (
      occ.toLowerCase().includes("mentor") ||
      occ === "Municipal Inspector" ||
      occ === "PWD Engineer" ||
      occ === "Urban Planner" ||
      email.toLowerCase().includes("mentor") ||
      email.toLowerCase().includes("admin") ||
      email === "life69623@gmail.com"
    );
  };

  const handleSeedScenarioInPresentation = async (scenarioId: string): Promise<Report | null> => {
    setIsSeedingPresentation(true);
    try {
      const res = await fetch("/api/reports/seed-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId, reportedBy: currentUser?.name || "Hackathon Judge" })
      });
      const data = await res.json();
      if (data.success) {
        // Force refresh state
        const queryParams = new URLSearchParams({
          search: searchQuery,
          category: selectedCategory,
          severity: selectedSeverity,
          status: selectedStatus,
          sort: sortBy
        });
        const refRes = await fetch(`/api/reports?${queryParams.toString()}`);
        const refData = await refRes.json();
        let finalReport = data.report;
        if (refData.success) {
          setReports(refData.reports);
          const freshReport = refData.reports.find((r: Report) => r.id === data.report.id);
          if (freshReport) {
            finalReport = freshReport;
          }
        } else {
          setReports((prev) => [data.report, ...prev]);
        }

        // Only open details modal if we are NOT in presentation mode
        if (!isPresentationMode) {
          setSelectedReportForDetails(finalReport);
        }
        return finalReport;
      } else {
        alert(data.error || "Failed to inject scenario.");
      }
    } catch (err: any) {
      console.error(err);
      alert("Error seeding presentation scenario.");
    } finally {
      setIsSeedingPresentation(false);
    }
    return null;
  };

  // Available categories for selection filter
  const CATEGORIES = [
    "All",
    "Pothole & Road Damage",
    "Broken Streetlight",
    "Garbage & Sanitation",
    "Waterlogging & Flooding",
    "Drainage & Sewerage",
    "Public Safety Hazard",
    "Other Public Welfare"
  ];

  // Fetch reports from Express server
  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        search: searchQuery,
        category: selectedCategory,
        severity: selectedSeverity,
        status: selectedStatus,
        sort: sortBy
      });

      const response = await fetch(`/api/reports?${queryParams.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch reports from server.");
      }

      const data = await response.json();
      if (data.success) {
        setReports(data.reports);
        setError(null);

        // Keep current selected modal report synchronized with refreshed backend details
        if (selectedReportForDetails) {
          const freshReport = data.reports.find((r: Report) => r.id === selectedReportForDetails.id);
          if (freshReport) {
            setSelectedReportForDetails(freshReport);
          }
        }
      } else {
        throw new Error(data.error || "Failed to parse reports.");
      }
    } catch (err: any) {
      console.error("Error retrieving civic board:", err);
      setError(err.message || "An unexpected error occurred while loading reports.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, selectedSeverity, selectedStatus, sortBy, selectedReportForDetails?.id]);

  // Initial load and filter reactive trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReports();
    }, 250); // Small debounce for typing in search field
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, selectedSeverity, selectedStatus, sortBy]);

  // Submit report to server
  const handleCreateReport = async (reportData: {
    title: string;
    description: string;
    imageBase64: string;
    mimeType: string;
    location: { lat: number; lng: number; address: string };
  }) => {
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(reportData)
      });

      if (!response.ok) {
        throw new Error("Server rejected report upload.");
      }

      const data = await response.json();
      if (data.success) {
        // Unshift the newly analyzed report to top of list
        setReports((prev) => [data.report, ...prev]);
        return data.report;
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      console.error("Failed uploading community report:", err);
      return null;
    }
  };

  // Upvote report
  const handleUpvote = async (id: string) => {
    try {
      const response = await fetch(`/api/reports/${id}/upvote`, {
        method: "POST"
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Update local state upvotes
          setReports((prev) =>
            prev.map((r) => {
              if (r.id === id) {
                return { ...r, upvotes: data.upvotes };
              }
              return r;
            })
          );
        }
      }
    } catch (err) {
      console.error("Upvote request failed:", err);
    }
  };

  // Update Status (simulating local municipal resolution)
  const handleStatusChange = async (id: string, status: IssueStatus) => {
    try {
      const response = await fetch(`/api/reports/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setReports((prev) =>
            prev.map((r) => {
              if (r.id === id) {
                return { ...r, status: data.status };
              }
              return r;
            })
          );
        }
      }
    } catch (err) {
      console.error("Failed to update status on server:", err);
    }
  };

  // Add Comment
  const handleAddComment = async (id: string, author: string, text: string): Promise<Comment | null> => {
    try {
      const response = await fetch(`/api/reports/${id}/comment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ author, text })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Update local reports list immediately
          setReports((prev) =>
            prev.map((r) => {
              if (r.id === id) {
                return { ...r, comments: [...r.comments, data.comment] };
              }
              return r;
            })
          );
          return data.comment;
        }
      }
    } catch (err) {
      console.error("Post comment request failed:", err);
    }
    return null;
  };

  // Delete report (moves to Recycle Bin)
  const handleDeleteReport = async (id: string) => {
    try {
      const response = await fetch(`/api/reports/${id}`, {
        method: "DELETE"
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setReports((prev) => prev.filter((r) => r.id !== id));
          if (selectedReportForDetails?.id === id) {
            setSelectedReportForDetails(null);
          }
          // Fetch updated recycle bin list
          fetchDeletedReports();
        }
      }
    } catch (err) {
      console.error("Deletion request failed:", err);
    }
  };

  // Fetch deleted reports from Recycle Bin
  const fetchDeletedReports = useCallback(async () => {
    try {
      const response = await fetch("/api/recycle-bin");
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDeletedReports(data.reports);
        }
      }
    } catch (err) {
      console.error("Failed to retrieve recycle bin content:", err);
    }
  }, []);

  // Restore deleted report
  const handleRestoreReport = async (id: string) => {
    try {
      const response = await fetch(`/api/reports/${id}/restore`, {
        method: "POST"
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Remove from local deleted reports list
          setDeletedReports((prev) => prev.filter((r) => r.id !== id));
          // Append to active reports list
          setReports((prev) => [...prev, data.report]);
        }
      }
    } catch (err) {
      console.error("Failed to restore plan from recycle bin:", err);
    }
  };

  // Permanently destroy report
  const handlePermanentDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/recycle-bin/${id}/permanent`, {
        method: "DELETE"
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDeletedReports((prev) => prev.filter((r) => r.id !== id));
        }
      }
    } catch (err) {
      console.error("Failed to permanently destroy plan:", err);
    }
  };

  // Empty whole recycle bin
  const handleClearRecycleBin = async () => {
    try {
      const response = await fetch("/api/recycle-bin/clear", {
        method: "POST"
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDeletedReports([]);
        }
      }
    } catch (err) {
      console.error("Failed to clear recycle bin:", err);
    }
  };

  // Save updated actionPlan for a report
  const handleUpdateActionPlan = async (id: string, actionPlan: string[]) => {
    try {
      const response = await fetch(`/api/reports/${id}/action-plan`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ actionPlan })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Update active reports state
          setReports((prev) =>
            prev.map((r) => {
              if (r.id === id) {
                return { ...r, actionPlan: data.actionPlan };
              }
              return r;
            })
          );
          // Sync detail modal
          if (selectedReportForDetails?.id === id) {
            setSelectedReportForDetails((prev) => {
              if (prev) {
                return { ...prev, actionPlan: data.actionPlan };
              }
              return null;
            });
          }
        }
      }
    } catch (err) {
      console.error("Failed to save updated action plan:", err);
    }
  };

  // Fetch deleted reports on tab transition
  useEffect(() => {
    if (activeTab === "recycle-bin") {
      fetchDeletedReports();
    }
  }, [activeTab, fetchDeletedReports]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedSeverity("All");
    setSelectedStatus("All");
    setSortBy("newest");
  };

  // If splash screen is active, render the splash screen component first
  if (showSplashScreen) {
    return (
      <div id="pulsepoint-splash-screen" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white font-sans overflow-hidden">
        {/* Glowing background highlights */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl animate-pulse pointer-events-none" />
        
        {/* Splash screen central visual elements */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-md">
          
          {/* Pulsing app logo */}
          <div className="w-24 h-24 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-blue-500/25 mb-8 relative">
            <div className="absolute inset-0 rounded-3xl bg-blue-500/25 animate-ping" style={{ animationDuration: "2s" }} />
            <svg className="w-12 h-12 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>

          {/* App Name */}
          <h1 className="text-4xl font-extrabold tracking-tight font-display bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-blue-200">
            PulsePoint AI
          </h1>
          
          {/* Tagline as specified by user */}
          <div className="mt-4 flex flex-col items-center gap-1">
            <span className="text-[10px] uppercase tracking-[0.2em] text-blue-400 font-extrabold leading-tight">
              From Problem Detection
            </span>
            <span className="text-xs text-slate-300 font-medium tracking-wide">
              to Community Action
            </span>
          </div>

          {/* Loading Animation */}
          <div className="mt-12 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
            <span className="text-[9px] text-slate-500 uppercase tracking-widest font-extrabold">
              Initializing community portal...
            </span>
          </div>
        </div>
      </div>
    );
  }

  // If user is not logged in, show the signup/login screen
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  // Get user initials for avatar
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  };

  // Filter reports submitted by the active logged-in user for their Account page
  const myReports = reports.filter((r) => r.reportedBy === currentUser.name);

  // Calculate total upvotes received by this user's reports
  const totalUpvotesOnMyReports = myReports.reduce((acc, r) => acc + r.upvotes, 0);

  return (
    <div id="pulsepoint-root" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 transition-colors duration-300 font-sans flex flex-col pb-20 md:pb-0 overflow-x-hidden w-full max-w-full">
      
      {/* 1. Header Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab("home")}>
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-blue-200 dark:shadow-none">
              <svg className="w-5 h-5 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 font-display leading-tight">
                PulsePoint AI
              </span>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mt-0.5">
                Civic Sentinel
              </span>
            </div>
          </div>

          {/* Desktop/Tablet Main Tab Selector buttons */}
          {!isPresentationMode ? (
            <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-850/80 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                id="desktop-tab-home"
                onClick={() => setActiveTab("home")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "home"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>District Dashboard</span>
              </button>
              <button
                id="desktop-tab-search"
                onClick={() => setActiveTab("search")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "search"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Hub</span>
              </button>
              <button
                id="desktop-tab-new"
                onClick={() => {
                  setActiveTab("new-report");
                  setIsNewReportOpen(true);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "new-report"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Plus className="w-3.5 h-3.5 text-blue-500" />
                <span>Report Issue</span>
              </button>
              <button
                id="desktop-tab-account"
                onClick={() => setActiveTab("account")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "account"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>My Profile</span>
              </button>
              <button
                id="desktop-tab-recycle-bin"
                onClick={() => setActiveTab("recycle-bin")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "recycle-bin"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                <span>Recycle Bin</span>
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-slate-950 border border-indigo-100 dark:border-indigo-900/60 rounded-xl">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              <span className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-widest font-display">
                Judge Dashboard Active
              </span>
            </div>
          )}

          {/* Right Action controls */}
          <div className="flex items-center gap-3">
            {/* Hackathon Presentation/Judge Mode Toggle */}
            <button
              onClick={() => setIsPresentationMode(!isPresentationMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                isPresentationMode 
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-500/20 animate-pulse" 
                  : "bg-slate-100 dark:bg-slate-850/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
              }`}
              title="Toggle Hackathon Presentation Mode"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isPresentationMode ? "text-yellow-300" : "text-indigo-550 dark:text-indigo-400"}`} />
              <span className="hidden sm:inline">Presentation Mode</span>
              <span className="sm:hidden">Judge</span>
            </button>

            {/* Theme mode controller centered & touch optimized */}
            <ThemeToggle />

             {/* User Profile Avatar with indicator */}
            {!isPresentationMode && (
              <div 
                id="header-user-badge" 
                onClick={() => setActiveTab("account")}
                className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                  {getInitials(currentUser.name)}
                </div>
                <div className="hidden lg:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[110px] leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium truncate max-w-[110px] leading-tight">
                    {currentUser.language}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>



      {/* 2. Main Tab Views Router Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 overflow-x-hidden">
        {isPresentationMode ? (
          <JudgeDashboard
            reports={reports}
            onSeedScenario={handleSeedScenarioInPresentation}
            isSeeding={isSeedingPresentation}
          />
        ) : (
          <>
            {/* TAB 1: HOME (Dashboard Overview & Feed) */}
            {activeTab === "home" && (
          <div id="tab-view-home" className="flex flex-col gap-6 animate-fade-in">
            {/* Hero Banner Section */}
            <section className="relative overflow-hidden py-10 px-6 sm:px-10 rounded-3xl bg-slate-900 text-white dark:bg-slate-900 border border-slate-800 transition-colors shadow-xl">
              <div className="absolute inset-0 opacity-20 mix-blend-color-dodge pointer-events-none">
                <div className="absolute top-1/2 left-1/4 w-72 h-72 bg-blue-500 rounded-full blur-3xl animate-pulse" />
                <div className="absolute bottom-5 right-1/4 w-72 h-72 bg-indigo-500 rounded-full blur-3xl animate-pulse" />
              </div>

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-300 text-[10px] font-bold uppercase tracking-wider mb-3">
                    <Sparkles className="w-3.5 h-3.5" /> Civic Intelligence Network
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight font-display">
                    Report Problems.
                    <br />
                    <span className="bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
                      AI Resolves with Honor.
                    </span>
                  </h2>
                  <p className="mt-3 text-xs text-slate-300 leading-relaxed font-sans">
                    Welcome, <strong className="text-blue-300">{currentUser.name}</strong>! PulsePoint AI acts as your municipal representative. Upload any public hazard (pothole, broken light, dump pile). Google Gemini immediately creates risk matrices, severity logs, and drafts official complaints in your preferred language (<span className="text-emerald-400 font-medium">{currentUser.language}</span>).
                  </p>
                </div>
                
                <div className="shrink-0 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => {
                      setActiveTab("new-report");
                      setIsNewReportOpen(true);
                    }}
                    className="flex items-center justify-center gap-1.5 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-900/30 dark:shadow-none hover:shadow-xl transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Report Local Hazard</span>
                  </button>
                  <button
                    onClick={() => setActiveTab("search")}
                    className="flex items-center justify-center gap-1.5 px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 hover:text-white transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Browse Filters</span>
                  </button>
                </div>
              </div>
            </section>

            {/* KPI stats blocks */}
            <DashboardStats reports={reports} />

            {/* Dedicated PulsePoint AI Agent Panel */}
            <PulsePointAgentPanel reports={reports} onReportCreated={fetchReports} />

            {/* Live Interactive Ward Map & Dispatch Control */}
            <WardMapPanel reports={reports} onViewReport={(r) => setSelectedReportForDetails(r)} />

            {/* Section Header */}
            <div className="flex items-center justify-between mt-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-display">
                  Live Hazard Monitoring
                </h3>
              </div>
              <button
                onClick={() => fetchReports()}
                className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Sync Real-time</span>
              </button>
            </div>

            {/* Main Reports List */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                <p className="text-xs text-slate-400 font-medium">Synchronizing community board...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg mx-auto flex flex-col items-center justify-center gap-4 shadow-sm">
                <div className="p-4 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                    Pristine Civic District
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    No hazards found right now. Tap "Report Local Hazard" above to register an issue.
                  </p>
                </div>
              </div>
            ) : (
              <div 
                id="reports-grid" 
                className={`grid gap-6 ${
                  isPresentationMode 
                    ? "grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto gap-8" 
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    onViewDetails={(r) => setSelectedReportForDetails(r)}
                    onUpvote={handleUpvote}
                    onStatusChange={handleStatusChange}
                    onDelete={
                      (isUserMentor(currentUser) || report.reportedBy === currentUser?.name)
                        ? handleDeleteReport
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
            
            <button
              onClick={() => setActiveTab("search")}
              className="mt-6 py-3.5 w-full bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <span>Open Advanced Civic Query & Filter Hub</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 2: SEARCH & FILTER HUB */}
        {activeTab === "search" && (
          <div id="tab-view-search" className="flex flex-col gap-6 animate-fade-in">
            <div className="text-left">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white font-display">
                Civic Query & Filter Hub
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pinpoint municipal bottlenecks, filter by category severity, and check priority indices.
              </p>
            </div>

            {/* Filter controls panel */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                    Interactive Filters
                  </h3>
                </div>
                <button
                  id="reset-filters-btn"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                {/* Search Input bar */}
                <div className="lg:col-span-4 flex flex-col gap-1">
                  <label htmlFor="search-input" className="text-[9px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider pl-1 font-display">
                    Search Keyword
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="search-input"
                      type="text"
                      placeholder="Search issues, streets, or landmarks..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-semibold transition-all font-sans"
                    />
                  </div>
                </div>

                {/* Category selection */}
                <div className="lg:col-span-3 flex flex-col gap-1">
                  <label htmlFor="category-select" className="text-[9px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider pl-1 font-display">
                    Category
                  </label>
                  <select
                    id="category-select"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-semibold cursor-pointer font-sans"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="text-black bg-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status selection */}
                <div className="lg:col-span-2 flex flex-col gap-1">
                  <label htmlFor="status-select" className="text-[9px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider pl-1 font-display">
                    Status
                  </label>
                  <select
                    id="status-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-semibold cursor-pointer font-sans"
                  >
                    <option value="All" className="text-black bg-white">All Statuses</option>
                    <option value="Reported" className="text-black bg-white">Reported</option>
                    <option value="In Progress" className="text-black bg-white">In Progress</option>
                    <option value="Resolved" className="text-black bg-white">Resolved</option>
                  </select>
                </div>

                {/* Severity filter */}
                <div className="lg:col-span-1.5 flex flex-col gap-1">
                  <label htmlFor="severity-select" className="text-[9px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider pl-1 font-display">
                    Severity
                  </label>
                  <select
                    id="severity-select"
                    value={selectedSeverity}
                    onChange={(e) => setSelectedSeverity(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-semibold cursor-pointer font-sans"
                  >
                    <option value="All" className="text-black bg-white">All</option>
                    <option value="Low" className="text-black bg-white">Low</option>
                    <option value="Medium" className="text-black bg-white">Medium</option>
                    <option value="High" className="text-black bg-white">High</option>
                    <option value="Critical" className="text-black bg-white">Critical</option>
                  </select>
                </div>

                {/* Sorting priority */}
                <div className="lg:col-span-1.5 flex flex-col gap-1">
                  <label htmlFor="sort-select" className="text-[9px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider pl-1 font-display">
                    Order
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-semibold cursor-pointer font-sans"
                  >
                    <option value="newest" className="text-black bg-white">Newest</option>
                    <option value="priority" className="text-black bg-white">Priority</option>
                    <option value="upvotes" className="text-black bg-white">Upvotes</option>
                    <option value="oldest" className="text-black bg-white">Oldest</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results section */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                <p className="text-xs text-slate-400 font-medium">Filtering catalog...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg mx-auto flex flex-col items-center justify-center gap-4">
                <div className="p-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
                  <Search className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                    No Matching Hazards
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Try adjusting your keyword query or resetting active filters.
                  </p>
                </div>
              </div>
            ) : (
              <div 
                id="filtered-reports-grid" 
                className={`grid gap-6 ${
                  isPresentationMode 
                    ? "grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto gap-8" 
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    onViewDetails={(r) => setSelectedReportForDetails(r)}
                    onUpvote={handleUpvote}
                    onStatusChange={handleStatusChange}
                    onDelete={
                      (isUserMentor(currentUser) || report.reportedBy === currentUser?.name)
                        ? handleDeleteReport
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REPORT NEW HAZARD VIEW */}
        {activeTab === "new-report" && (
          <div id="tab-view-new-report" className="max-w-2xl mx-auto flex flex-col gap-6 animate-fade-in">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white font-display">
                Report a New Issue
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upload a photo, choose coordinates, and trigger Gemini multi-step analysis.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm text-slate-850 dark:text-slate-100">
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-6 leading-relaxed">
                Click below to launch our comprehensive, fully localized hazard logging assistant panel. This will deploy the PulsePoint agent directly over your viewport.
              </p>

              <button
                id="embedded-report-launch"
                onClick={() => setIsNewReportOpen(true)}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/10 dark:shadow-none hover:shadow-xl hover:from-blue-700 hover:to-indigo-700 transition-all cursor-pointer"
              >
                <Plus className="w-5 h-5" />
                <span>Launch Photo & Location Upload Panel</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: ACCOUNT / PROFILE PAGE */}
        {activeTab === "account" && (
          <div id="tab-view-account" className="max-w-4xl mx-auto flex flex-col gap-6 animate-fade-in pb-10">
            
            {/* User Profile Header Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
                {/* Large Profile Initials Avatar */}
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-md shadow-blue-200/50 dark:shadow-none">
                  {getInitials(currentUser.name)}
                </div>

                <div className="flex-1 flex flex-col gap-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white font-display">
                      {currentUser.name}
                    </h2>
                    <span className="inline-flex self-center px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded uppercase tracking-wider">
                      {currentUser.occupation || "Concerned Citizen"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {currentUser.email}
                  </p>

                  {/* Account properties: language toggle */}
                  <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <Globe className="w-4 h-4 text-slate-400" />
                      <span>Language preference:</span>
                      <select
                        id="profile-lang-select"
                        value={currentUser.language}
                        onChange={(e) => {
                          const updated = { ...currentUser, language: e.target.value };
                          setCurrentUser(updated);
                          localStorage.setItem("pulsepoint_user", JSON.stringify(updated));
                        }}
                        className="ml-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-white cursor-pointer focus:outline-none"
                      >
                        <option value="English" className="text-black bg-white">English</option>
                        <option value="हिन्दी (Hindi)" className="text-black bg-white">हिन्दी (Hindi)</option>
                        <option value="Español (Spanish)" className="text-black bg-white">Español (Spanish)</option>
                        <option value="Français (French)" className="text-black bg-white">Français (French)</option>
                        <option value="العربية (Arabic)" className="text-black bg-white">العربية (Arabic)</option>
                        <option value="বাংলা (Bengali)" className="text-black bg-white">বাংলা (Bengali)</option>
                        <option value="मराठी (Marathi)" className="text-black bg-white">मराठी (Marathi)</option>
                        <option value="తెలుగు (Telugu)" className="text-black bg-white">తెలుగు (Telugu)</option>
                        <option value="தமிழ் (Tamil)" className="text-black bg-white">தமிழ் (Tamil)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  id="profile-logout-btn"
                  onClick={() => {
                    localStorage.removeItem("pulsepoint_user");
                    setCurrentUser(null);
                  }}
                  className="sm:self-start px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-xs font-bold rounded-xl text-red-600 dark:text-red-400 flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200/40 dark:border-slate-700/40"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>

              {/* Status statistics counters */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-150 dark:border-slate-800/80 text-center">
                <div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white font-display">
                    {myReports.length}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">
                    Filed Hazards
                  </p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white font-display">
                    {totalUpvotesOnMyReports}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">
                    Upvotes Earned
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="inline-flex items-center gap-1 text-xs text-amber-500 font-extrabold">
                    <Award className="w-4 h-4 text-amber-500 animate-bounce" />
                    <span>Level {myReports.length >= 5 ? 'Gold' : myReports.length >= 2 ? 'Silver' : 'Bronze'}</span>
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">
                    Civic standing
                  </p>
                </div>
              </div>
            </div>

            {/* My Filed Reports Feed section */}
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-display border-b border-slate-200 dark:border-slate-800 pb-2">
                My Submitted Issues
              </h3>

              {myReports.length === 0 ? (
                <div className="text-center py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-3 shadow-sm">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    You have not reported any community issues yet. When you report public road hazards, broken lights or dumpsters, they will be cataloged and tracked directly under your active account.
                  </p>
                  <button
                    onClick={() => {
                      setActiveTab("new-report");
                      setIsNewReportOpen(true);
                    }}
                    className="mt-2 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer"
                  >
                    File Your First Issue Report
                  </button>
                </div>
              ) : (
                <div id="my-reports-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                  {myReports.map((report) => (
                    <ReportCard
                      key={report.id}
                      report={report}
                      onViewDetails={(r) => setSelectedReportForDetails(r)}
                      onUpvote={handleUpvote}
                      onStatusChange={handleStatusChange}
                      onDelete={
                        (isUserMentor(currentUser) || report.reportedBy === currentUser?.name)
                          ? handleDeleteReport
                          : undefined
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: RECYCLE BIN */}
        {activeTab === "recycle-bin" && (
          <div id="tab-view-recycle-bin" className="max-w-5xl mx-auto flex flex-col gap-6 animate-fade-in pb-10 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white font-display flex items-center gap-2">
                  <Trash2 className="w-6 h-6 text-red-500 animate-pulse" />
                  Civic Recycle Bin
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Restore deleted reports and action plans, or permanently destroy archived datasets.
                </p>
              </div>

              {deletedReports.length > 0 && (
                <button
                  id="clear-recycle-bin-btn"
                  onClick={handleClearRecycleBin}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-650 dark:text-red-400 text-xs font-black rounded-xl border border-red-200/50 dark:border-red-900/50 transition-colors cursor-pointer"
                >
                  Clear Entire Bin
                </button>
              )}
            </div>

            {deletedReports.length === 0 ? (
              <div className="text-center py-20 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-4 max-w-lg mx-auto">
                <div className="p-4 rounded-full bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-500">
                  <Trash2 className="w-10 h-10 text-slate-350" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                    Recycle Bin is Empty
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Any deleted public hazard reports, action plan files, or community drafts will temporarily reside here before permanent erasure.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {deletedReports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col sm:flex-row bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all p-4 gap-4"
                  >
                    {/* Mini image thumbnail */}
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 overflow-hidden relative">
                      <img
                        src={report.imageUrl}
                        alt={report.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "https://images.unsplash.com/photo-1599740831146-80a6b7bd06c8?auto=format&fit=crop&w=300&q=80";
                        }}
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-between text-left min-w-0">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {report.category}
                          </span>
                          <span className="text-[8px] font-bold text-slate-400 font-mono">
                            Deleted {new Date((report as any).deletedAt || report.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate mt-1">
                          {report.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                          {report.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-150 dark:border-slate-800/80">
                        <button
                          onClick={() => handleRestoreReport(report.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          onClick={() => handlePermanentDelete(report.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-300 hover:text-red-650 dark:hover:text-red-400 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Destroy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
          </>
        )}
      </main>

      {/* 3. Instagram-style bottom Navigation Menu Bar (Active ONLY on Mobile/Tablets) */}
      {!isPresentationMode && (
        <nav id="mobile-instagram-navigation" className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 h-16 flex items-center justify-around pb-safe transition-colors duration-300">
          <button
            id="mobile-nav-home"
            onClick={() => setActiveTab("home")}
            className="flex flex-col items-center justify-center gap-1 w-14 h-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="Home"
          >
            <Home className={`w-5 h-5 transition-transform ${activeTab === "home" ? "text-blue-600 dark:text-blue-400 scale-110 font-bold" : ""}`} />
            <span className={`text-[9px] font-bold ${activeTab === "home" ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"}`}>District Dashboard</span>
          </button>

          <button
            id="mobile-nav-search"
            onClick={() => setActiveTab("search")}
            className="flex flex-col items-center justify-center gap-1 w-14 h-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="Search"
          >
            <Search className={`w-5 h-5 transition-transform ${activeTab === "search" ? "text-blue-600 dark:text-blue-400 scale-110 font-bold" : ""}`} />
            <span className={`text-[9px] font-bold ${activeTab === "search" ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"}`}>Search</span>
          </button>

          {/* Dynamic Plus button */}
          <button
            id="mobile-nav-new"
            onClick={() => {
              setActiveTab("new-report");
              setIsNewReportOpen(true);
            }}
            className="flex flex-col items-center justify-center gap-1 w-14 h-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="New Report"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-200 dark:shadow-none hover:scale-105 transition-all">
              <Plus className="w-5 h-5" />
            </div>
          </button>

          <button
            id="mobile-nav-account"
            onClick={() => setActiveTab("account")}
            className="flex flex-col items-center justify-center gap-1 w-14 h-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="Profile"
          >
            <div className={`w-5 h-5 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-[9px] font-black flex items-center justify-center border transition-all ${
              activeTab === "account" ? "border-blue-500 dark:border-blue-400 scale-110" : "border-transparent"
            }`}>
              {getInitials(currentUser.name)}
            </div>
            <span className={`text-[9px] font-bold ${activeTab === "account" ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"}`}>Profile</span>
          </button>

          <button
            id="mobile-nav-recycle-bin"
            onClick={() => setActiveTab("recycle-bin")}
            className="flex flex-col items-center justify-center gap-1 w-14 h-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="Recycle Bin"
          >
            <Trash2 className={`w-5 h-5 transition-transform ${activeTab === "recycle-bin" ? "text-red-500 scale-110 font-bold" : "text-slate-400 dark:text-slate-500"}`} />
            <span className={`text-[9px] font-bold ${activeTab === "recycle-bin" ? "text-red-500" : "text-slate-400 dark:text-slate-500"}`}>Bin</span>
          </button>
        </nav>
      )}

      {/* 4. Modals Overlay Triggers */}
      {isNewReportOpen && (
        <NewReportModal
          onClose={() => setIsNewReportOpen(false)}
          onSubmitReport={handleCreateReport}
        />
      )}

      {selectedReportForDetails && (
        <ReportDetailsModal
          report={selectedReportForDetails}
          onClose={() => setSelectedReportForDetails(null)}
          onAddComment={handleAddComment}
          currentUser={currentUser}
          onUpdateActionPlan={handleUpdateActionPlan}
        />
      )}

      {/* 5. Footer details (Hidden on Mobile view to maintain app authenticity) */}
      <footer className="hidden md:block bg-slate-900 text-white border-t border-slate-800 dark:bg-black mt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white font-black text-sm">
              PP
            </div>
            <div>
              <span className="font-bold text-slate-200">PulsePoint AI</span>
              <p className="text-[10px] text-slate-400">
                 community problem-solving agent network
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 max-w-md text-center md:text-right leading-relaxed">
            Engineered with React, Vite, Tailwind CSS, Express, and Google Gemini.
            All code prepared to be production-ready and fully compatible with Google Cloud Run and Firebase.
          </p>
        </div>
      </footer>
    </div>
  );
}
