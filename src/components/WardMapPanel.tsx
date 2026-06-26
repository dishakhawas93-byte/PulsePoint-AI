import React, { useState, useEffect } from "react";
import { Report } from "../types";
import {
  Map,
  Compass,
  Bell,
  Send,
  MessageSquare,
  Mail,
  Smartphone,
  CheckCircle,
  AlertCircle,
  Navigation,
  Globe
} from "lucide-react";

interface WardMapPanelProps {
  reports: Report[];
  onViewReport: (report: Report) => void;
}

interface MapNotification {
  id: string;
  reportTitle: string;
  type: "broadcast" | "whatsapp" | "email" | "sms";
  message: string;
  timestamp: string;
}

export default function WardMapPanel({ reports, onViewReport }: WardMapPanelProps) {
  const [selectedCity, setSelectedCity] = useState<string>("All");
  const [hoveredReport, setHoveredReport] = useState<Report | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [notifications, setNotifications] = useState<MapNotification[]>([]);
  const [activeAlert, setActiveAlert] = useState<{ type: string; msg: string } | null>(null);

  // Auto-select the first report on load
  useEffect(() => {
    if (reports.length > 0 && !selectedReport) {
      setSelectedReport(reports[0]);
    }
  }, [reports]);

  // Clear active notification alert banner after 4s
  useEffect(() => {
    if (activeAlert) {
      const timer = setTimeout(() => setActiveAlert(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [activeAlert]);

  // Dynamic extraction of distinct cities actually reported, fallback to defaults
  const defaultCities = ["Delhi", "Mumbai", "Bengaluru"];
  const activeCities = Array.from(
    new Set(
      reports.map((r) => {
        const address = r.location.address || "";
        const addrLower = address.toLowerCase();
        if (addrLower.includes("delhi")) return "Delhi";
        if (addrLower.includes("mumbai")) return "Mumbai";
        if (addrLower.includes("bengaluru") || addrLower.includes("bangalore")) return "Bengaluru";
        if (addrLower.includes("kolkata")) return "Kolkata";
        if (addrLower.includes("chennai")) return "Chennai";
        if (addrLower.includes("hyderabad")) return "Hyderabad";
        if (addrLower.includes("pune")) return "Pune";
        if (addrLower.includes("jaipur")) return "Jaipur";
        
        // Extract from comma list
        const parts = address.split(",");
        if (parts.length > 1) {
          const possible = parts[parts.length - 2]?.trim();
          if (possible && possible.length > 2 && possible.length < 20 && !/\d{5}/.test(possible)) {
            // Capitalize first letter
            return possible.charAt(0).toUpperCase() + possible.slice(1);
          }
        }
        return null;
      }).filter((c): c is string => !!c)
    )
  );

  const filterCities = Array.from(new Set(["All", ...defaultCities, ...activeCities]));

  // Filter reports by selected city
  const filteredReports = reports.filter((r) => {
    if (selectedCity === "All") return true;
    return r.location.address.toLowerCase().includes(selectedCity.toLowerCase());
  });

  // Calculate coordinates bounding box or use fallback grid mapping
  const getMapPosition = (lat: number, lng: number) => {
    if (filteredReports.length === 0) return { x: 50, y: 50 };

    // Grouping locations around centers or calculating min/max
    const lats = filteredReports.map((r) => r.location.lat);
    const lngs = filteredReports.map((r) => r.location.lng);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latRange = maxLat - minLat || 1;
    const lngRange = maxLng - minLng || 1;

    // Convert to percentage with padding (15% to 85% to stay in bounds)
    const x = 15 + ((lng - minLng) / lngRange) * 70;
    const y = 85 - ((lat - minLat) / latRange) * 70; // Invert Y because SVG coordinates start from top-left

    return { x, y };
  };

  // Trigger dispatch notification system
  const handleTriggerNotification = (type: "broadcast" | "whatsapp" | "email" | "sms") => {
    if (!selectedReport) return;

    let alertMsg = "";
    let systemMsg = "";

    switch (type) {
      case "broadcast":
        alertMsg = "📡 Citizen Geo-Broadcast Dispatched!";
        systemMsg = `Emergency broadcast alert sent to 1,420 registered citizens within 1.5km of ${selectedReport.title}.`;
        break;
      case "whatsapp":
        alertMsg = "💬 WhatsApp Group Alert Sent!";
        systemMsg = `Civic update and upvote campaign broadcast to 'PulsePoint ${selectedCity === "All" ? "Local" : selectedCity} Ward' community groups.`;
        break;
      case "email":
        alertMsg = "✉️ Formal Authority Email Sent!";
        systemMsg = `Pre-compiled dual-lingual formal complaint dispatched to ${selectedReport.responsibleAuthority} official inbox.`;
        break;
      case "sms":
        alertMsg = "📱 SMS Emergency Dispatch Sent!";
        systemMsg = `Instant SMS alert logged with the Ward Councillor and Duty Engineer for immediate tracking.`;
        break;
    }

    setActiveAlert({ type, msg: systemMsg });

    // Store in internal notification log history
    const newLog: MapNotification = {
      id: "notif_" + Date.now().toString(36),
      reportTitle: selectedReport.title,
      type,
      message: systemMsg,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    };

    setNotifications((prev) => [newLog, ...prev].slice(0, 5));
  };

  return (
    <div
      id="ward-map-integration"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm transition-all flex flex-col gap-5 w-full font-sans"
    >
      {/* 1. Widget Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
            <Map className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide font-display">
              Community Risk Map & Dispatch Hub
            </h3>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mt-1">
              Interactive Geo-Sensing & Notification Controls
            </p>
          </div>
        </div>

        {/* City Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-850 p-1 rounded-xl border border-slate-200 dark:border-slate-800/60 self-start sm:self-auto max-w-full">
          {filterCities.map((city) => (
            <button
              key={city}
              onClick={() => {
                setSelectedCity(city);
                setSelectedReport(null);
              }}
              className={`px-3 py-1 rounded-lg text-[10px] font-extrabold tracking-wider uppercase transition-all cursor-pointer ${
                selectedCity === city
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Main Live Alert Banner */}
      {activeAlert && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-400 rounded-2xl p-3 flex items-start gap-2.5 animate-slide-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 animate-bounce" />
          <div className="text-xs">
            <span className="font-extrabold uppercase tracking-wide mr-1.5 block">
              SYSTEM SUCCESS DISPATCHED
            </span>
            <span className="font-medium text-slate-600 dark:text-slate-350">{activeAlert.msg}</span>
          </div>
        </div>
      )}

      {/* 3. Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[350px]">
        {/* Interactive Visual Map Container (SVG) */}
        <div className="lg:col-span-7 bg-slate-950 dark:bg-black rounded-2xl relative border border-slate-900 overflow-hidden flex flex-col justify-between p-3 select-none h-[350px] lg:h-auto shadow-inner">
          
          {/* Compass Rose Header Graphic */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 text-slate-500 text-[10px] font-mono tracking-widest uppercase">
            <Compass className="w-3.5 h-3.5 text-blue-500 animate-spin" style={{ animationDuration: "12s" }} />
            <span>GEO-RADAR GRID COMPLIANT</span>
          </div>

          <div className="absolute top-3 right-3 text-slate-600 text-[9px] font-mono">
            {selectedCity === "All" ? "DISTRICT OVERVIEW MODE" : `${selectedCity.toUpperCase()} WARD MESH`}
          </div>

          {/* SVG Map Grid Layout */}
          <div className="w-full h-full flex items-center justify-center relative mt-4">
            
            {/* Visual Vector Grid Lines */}
            <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
              {/* Fake administrative ward border lines */}
              <path d="M 50,20 C 120,40 180,80 220,150" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
              <path d="M 120,180 C 140,240 280,260 320,300" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
            </svg>

            {/* Glowing background highlights representing ward centers */}
            <div className="absolute top-1/3 left-1/3 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl animate-pulse" />

            {/* Map Pins / Indicators */}
            {filteredReports.map((report) => {
              const { x, y } = getMapPosition(report.location.lat, report.location.lng);
              const isActive = selectedReport?.id === report.id;
              const isHovered = hoveredReport?.id === report.id;

              // Color coordinate based on severity
              const getPinColor = () => {
                if (report.status === "Resolved") return "bg-emerald-500 text-emerald-500";
                if (report.severity === "Critical") return "bg-red-500 text-red-500";
                if (report.severity === "High") return "bg-orange-500 text-orange-500";
                if (report.severity === "Medium") return "bg-amber-500 text-amber-500";
                return "bg-blue-500 text-blue-500";
              };

              return (
                <button
                  key={report.id}
                  id={`map-pin-${report.id}`}
                  onClick={() => setSelectedReport(report)}
                  onMouseEnter={() => setHoveredReport(report)}
                  onMouseLeave={() => setHoveredReport(null)}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer z-20 focus:outline-none transition-all duration-300"
                >
                  {/* Pin Pulse effect */}
                  <span className={`absolute inline-flex h-6 w-6 rounded-full opacity-40 animate-ping -left-1.5 -top-1.5 pointer-events-none ${getPinColor().split(" ")[0]}`} />
                  
                  {/* Pin Dot */}
                  <div
                    className={`w-3.5 h-3.5 rounded-full border border-black shadow-lg flex items-center justify-center transition-all ${getPinColor().split(" ")[0]} ${
                      isActive ? "scale-150 ring-4 ring-white dark:ring-slate-800" : isHovered ? "scale-125" : ""
                    }`}
                  >
                    <div className="w-1 h-1 bg-white rounded-full" />
                  </div>

                  {/* Micro Tooltip */}
                  {(isHovered || isActive) && (
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-5 bg-slate-900/95 border border-slate-700 text-white rounded-lg p-2 text-[10px] w-36 shadow-xl pointer-events-none z-30 font-bold leading-normal text-center">
                      <p className="truncate font-display">{report.title}</p>
                      <span className="text-[8px] text-slate-400 mt-0.5 block uppercase">
                        {report.category} • {report.status}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Map Compass/Scale footer details */}
          <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono border-t border-slate-900/60 pt-2 px-1">
            <div className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-600 animate-spin" style={{ animationDuration: "20s" }} />
              <span>RADAR LAT: {selectedReport ? selectedReport.location.lat.toFixed(4) : "0.0000"}°N</span>
              <span className="text-slate-800">|</span>
              <span>LNG: {selectedReport ? selectedReport.location.lng.toFixed(4) : "0.0000"}°E</span>
            </div>
            <span>SCALE: 1:12,400</span>
          </div>
        </div>

        {/* AI Resolution Center */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/20 p-4 rounded-2xl">
          {selectedReport ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              {/* Mini report sheet */}
              <div className="flex flex-col gap-2 text-left">
                <span className="inline-flex self-start px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
                  {selectedReport.category}
                </span>
                
                <h4 className="text-sm font-black text-slate-900 dark:text-slate-100 line-clamp-1 leading-snug">
                  {selectedReport.title}
                </h4>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{selectedReport.location.address}</span>
                </p>

                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-150/60 dark:border-slate-800 text-[10px]">
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Priority Score</span>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5 block">{selectedReport.priorityScore}/10 Priority</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-150/60 dark:border-slate-800 text-[10px]">
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Responsible Cell</span>
                    <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 mt-0.5 block truncate" title={selectedReport.responsibleAuthority}>
                      {selectedReport.responsibleAuthority}
                    </span>
                  </div>
                </div>
              </div>

              {/* ACTION: MAP INTEGRATION NOTIFICATION BUTTONS */}
              <div className="border-t border-slate-200/50 dark:border-slate-800 pt-3 text-left">
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-2.5 font-display">
                  Geo-Notification Dispatch Controls
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="map-notif-broadcast"
                    onClick={() => handleTriggerNotification("broadcast")}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-blue-100 dark:border-blue-900/40 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold transition-all cursor-pointer shadow-sm text-left"
                  >
                    <Bell className="w-4 h-4 text-blue-500 shrink-0" />
                    <div className="flex flex-col leading-none">
                      <span className="font-extrabold text-[10px]">BroadCast</span>
                      <span className="text-[8px] text-slate-400 font-normal mt-0.5">Nearby Citizens</span>
                    </div>
                  </button>

                  <button
                    id="map-notif-whatsapp"
                    onClick={() => handleTriggerNotification("whatsapp")}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-slate-800 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-bold transition-all cursor-pointer shadow-sm text-left"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="flex flex-col leading-none">
                      <span className="font-extrabold text-[10px]">WhatsApp</span>
                      <span className="text-[8px] text-slate-400 font-normal mt-0.5">Local Civic Group</span>
                    </div>
                  </button>

                  <button
                    id="map-notif-email"
                    onClick={() => handleTriggerNotification("email")}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-bold transition-all cursor-pointer shadow-sm text-left"
                  >
                    <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div className="flex flex-col leading-none">
                      <span className="font-extrabold text-[10px]">Email Official</span>
                      <span className="text-[8px] text-slate-400 font-normal mt-0.5">Dispatched Letter</span>
                    </div>
                  </button>

                  <button
                    id="map-notif-sms"
                    onClick={() => handleTriggerNotification("sms")}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-amber-100 dark:border-amber-900/40 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 text-slate-800 dark:text-slate-200 hover:text-amber-650 dark:hover:text-amber-400 text-xs font-bold transition-all cursor-pointer shadow-sm text-left"
                  >
                    <Smartphone className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="flex flex-col leading-none">
                      <span className="font-extrabold text-[10px]">SMS Authority</span>
                      <span className="text-[8px] text-slate-400 font-normal mt-0.5">Duty Engineer</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* View Full Sheet trigger button */}
              <button
                onClick={() => onViewReport(selectedReport)}
                className="w-full py-2 bg-slate-900 text-white dark:bg-slate-800 dark:hover:bg-slate-700 hover:bg-slate-850 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all border border-transparent hover:border-slate-700/50"
              >
                <span>Examine Resolutions & Complaints Sheet</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center gap-2">
              <AlertCircle className="w-8 h-8 text-slate-350" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">AI Resolution Center Ready</p>
              <p className="text-[10px] text-slate-400">Select any hazard on the Community Risk Map to load deep agentic resolution paths.</p>
            </div>
          )}

          {/* Mini Log Feed showing past alerts */}
          {notifications.length > 0 && (
            <div className="border-t border-slate-200/50 dark:border-slate-800 pt-3 text-left">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                Live Dispatch Log Feed
              </span>
              <div className="flex flex-col gap-1.5 max-h-[85px] overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div key={n.id} className="flex items-start justify-between gap-2 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-[10px] leading-tight">
                    <span className="text-slate-600 dark:text-slate-300 font-medium truncate max-w-[70%]">
                      <strong>[{n.timestamp}]</strong> {n.reportTitle} (SMS/Alert sent)
                    </span>
                    <span className="text-[8px] font-extrabold uppercase tracking-wide text-indigo-500">{n.type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
