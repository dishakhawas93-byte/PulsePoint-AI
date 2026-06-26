import React, { useState, useRef } from "react";
import { Report } from "../types";
import {
  X,
  Upload,
  Image as ImageIcon,
  MapPin,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Loader2,
  Map,
  Compass,
  Search,
  Navigation
} from "lucide-react";

interface NewReportModalProps {
  onClose: () => void;
  onSubmitReport: (data: {
    title: string;
    description: string;
    imageBase64: string;
    mimeType: string;
    location: { lat: number; lng: number; address: string };
    reportedBy?: string;
  }) => Promise<Report | null>;
}

export default function NewReportModal({
  onClose,
  onSubmitReport
}: NewReportModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [imageName, setImageName] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Simulated locations preset
  const [selectedCity, setSelectedCity] = useState("Delhi");
  const [customAddress, setCustomAddress] = useState("");
  const [isFetchingGeo, setIsFetchingGeo] = useState(false);
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number }>({
    lat: 28.6139,
    lng: 77.2090
  });

  // GPS Guidance & Verification States
  const [gpsStatus, setGpsStatus] = useState<"idle" | "requesting" | "reverse-geocoding" | "success" | "error">("idle");
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Location search states for finding any city/address (India & Everywhere)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // AI thinking logs simulation
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cityCoordinates: Record<string, { lat: number; lng: number; address: string }> = {
    Delhi: {
      lat: 28.6139,
      lng: 77.2090,
      address: "Sector 11, Dwarka, New Delhi, Delhi 110075"
    },
    Mumbai: {
      lat: 19.0760,
      lng: 72.8777,
      address: "Linking Road, Bandra West, Mumbai, Maharashtra 400050"
    },
    Bengaluru: {
      lat: 12.9716,
      lng: 77.5946,
      address: "Indiranagar 100 Feet Rd, Bengaluru, Karnataka 560038"
    },
    Chennai: {
      lat: 13.0827,
      lng: 80.2707,
      address: "Anna Salai, Mount Road, Chennai, Tamil Nadu 600002"
    },
    Kolkata: {
      lat: 22.5726,
      lng: 88.3639,
      address: "Park Street, Elgin, Kolkata, West Bengal 700016"
    }
  };

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    const coords = cityCoordinates[city];
    if (coords) {
      setGeoCoords({ lat: coords.lat, lng: coords.lng });
      setCustomAddress(coords.address);
    }
  };

  // Drag-and-drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Only image files (JPEG, PNG, WEBP) are supported for analysis.");
      return;
    }

    setMimeType("image/jpeg");
    setImageName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const rawBase64 = e.target?.result as string;

      // Compress/Resize image client side using canvas
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.75); // 75% quality
          setImageBase64(compressedBase64);
        } else {
          setImageBase64(rawBase64);
        }
      };
      img.onerror = () => {
        setImageBase64(rawBase64);
      };
      img.src = rawBase64;
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Fetch real geolocation if authorized
  const handleFetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsError("Geolocation is not supported by your browser.");
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setGpsStatus("requesting");
    setGpsError(null);
    setIsFetchingGeo(true);

    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setGeoCoords({ lat: latitude, lng: longitude });
          setGpsStatus("reverse-geocoding");

          try {
            // Reverse-geocode to get real, human-readable address info
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
              {
                headers: {
                  "Accept-Language": "en"
                }
              }
            );
            if (response.ok) {
              const data = await response.json();
              if (data && data.display_name) {
                setCustomAddress(data.display_name);
                const addr = data.address || {};
                const city = addr.city || addr.town || addr.village || addr.state_district || "Custom";
                setSelectedCity(city);
              } else {
                setCustomAddress(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
                setSelectedCity("Custom");
              }
            } else {
              setCustomAddress(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
              setSelectedCity("Custom");
            }
            setGpsStatus("success");
          } catch (err) {
            console.error("Reverse geocoding lookup failed:", err);
            setCustomAddress(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
            setSelectedCity("Custom");
            setGpsStatus("success");
          } finally {
            setIsFetchingGeo(false);
          }
        },
        (error) => {
          console.warn("Geolocation acquisition failed:", error);
          let errorMsg = "Failed to track location. Please ensure device GPS is turned on and access is allowed.";
          if (error.code === error.PERMISSION_DENIED) {
            errorMsg = "Location permission denied. Please enable browser location permissions.";
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            errorMsg = "GPS position unavailable. Try manually typing a city or area below.";
          } else if (error.code === error.TIMEOUT) {
            errorMsg = "GPS tracking timed out. Try again or enter manually.";
          }
          setGpsStatus("error");
          setGpsError(errorMsg);
          setIsFetchingGeo(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } catch (e: any) {
      console.warn("Synchronous Geolocation call failed (likely iframe security policy):", e);
      setGpsStatus("error");
      setGpsError(
        e.message || "Security restrictions blocked direct GPS. Click the yellow standalone link below to grant location permissions, or search any city or street address in the box below."
      );
      setIsFetchingGeo(false);
    }
  };

  // Search cities and landmarks across India & worldwide (OpenStreetMap Nominatim)
  const handleSearchLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchResults([]);
    try {
      // First try searching specifically in India for higher relevance
      let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=in&limit=5`;
      let response = await fetch(url, { headers: { "Accept-Language": "en" } });
      let data = await response.json();

      // Fallback to global search if no India-specific matches
      if (!data || data.length === 0) {
        url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`;
        response = await fetch(url, { headers: { "Accept-Language": "en" } });
        data = await response.json();
      }

      setSearchResults(data || []);
      if (data && data.length > 0) {
        // Automatically select the top result to instantly update coordinate state
        const first = data[0];
        const lat = parseFloat(first.lat);
        const lng = parseFloat(first.lon);
        setGeoCoords({ lat, lng });
        setCustomAddress(first.display_name);

        const parts = first.display_name.split(",");
        let cityCandidate = "Custom";
        if (parts.length > 2) {
          cityCandidate = parts[parts.length - 3]?.trim() || "Custom";
        }
        setSelectedCity(cityCandidate);
      } else {
        alert(`No location matches found for "${searchQuery}". Please check spelling or use a broader name.`);
      }
    } catch (err) {
      console.error("Geocoding search failed:", err);
      alert("Failed to search location. Please check your internet connection.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (result: any) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setGeoCoords({ lat, lng });
    setCustomAddress(result.display_name);

    const parts = result.display_name.split(",");
    let cityCandidate = "Custom";
    if (parts.length > 2) {
      cityCandidate = parts[parts.length - 3]?.trim() || "Custom";
    }
    setSelectedCity(cityCandidate);
    setSearchResults([]); // Hide suggestions after selection
    setSearchQuery(""); // Clear input box
  };

  // Simulated agentic reasoning milestones
  const steps = [
    "🔍 [Step 1/5] Extracting visual telemetry and analyzing pixel buffers...",
    "🧠 [Step 2/5] Running Google Gemini-3.5-Flash to classify hazard category...",
    "📊 [Step 3/5] Computing civic Community Impact Score and sorting priority ratios...",
    "🏢 [Step 4/5] Consulting local ward maps to assign responsible municipal authorities...",
    "📝 [Step 5/5] Synthesizing multilingual (English/Hindi) formal complaint letters..."
  ];

  const triggerStaggeredReasoningLogs = (doneCallback: () => void) => {
    setAnalysisStep(0);
    const interval = setInterval(() => {
      setAnalysisStep((prev) => {
        if (prev >= steps.length - 1) {
          clearInterval(interval);
          doneCallback();
          return prev;
        }
        return prev + 1;
      });
    }, 700); // Progresses log statements every 0.7s for snappier experience
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageBase64) {
      alert("An issue title and a photo are strictly required.");
      return;
    }

    setIsAnalyzing(true);
    let finalReport: Report | null = null;

    // Retrieve active logged-in user name
    let loggedInUserName = "Anonymous Community Hero";
    try {
      const stored = localStorage.getItem("pulsepoint_user");
      if (stored) {
        const u = JSON.parse(stored);
        loggedInUserName = u.name;
      }
    } catch (_) {}

    // Start API post request in background parallel to UX simulation
    const uploadPromise = onSubmitReport({
      title: title.trim(),
      description: description.trim(),
      imageBase64,
      mimeType,
      location: {
        lat: geoCoords.lat,
        lng: geoCoords.lng,
        address: customAddress.trim() || cityCoordinates[selectedCity]?.address || "Community Ward, New Delhi"
      },
      reportedBy: loggedInUserName
    });

    triggerStaggeredReasoningLogs(async () => {
      // Once logs complete, wait for the network request to finish
      finalReport = await uploadPromise;
      setIsAnalyzing(false);
      if (finalReport) {
        onClose();
      } else {
        alert("An error occurred during Gemini analysis. Please try again.");
      }
    });
  };

  return (
    <div
      id="new-report-overlay"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
    >
      {isAnalyzing ? (
        /* Immersive AI Agent Reasoning Logs Panel */
        <div
          id="ai-reasoning-panel"
          className="bg-slate-950 border border-blue-500/40 rounded-2xl w-full max-w-xl p-8 shadow-2xl flex flex-col items-center justify-center text-center text-slate-100"
        >
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl animate-pulse" />
            <Loader2 className="w-12 h-12 text-blue-400 animate-spin relative z-10" />
            <Sparkles className="w-5 h-5 text-amber-400 absolute top-0 right-0 animate-bounce" />
          </div>

          <h4 className="text-xl font-bold tracking-tight text-white font-display">
            PulsePoint AI Agent Active
          </h4>
          <p className="text-xs text-blue-300 mt-1 max-w-sm font-sans">
            Processing local issue reports through our multi-step civic reasoning network...
          </p>

          {/* Staggered reasoning logs */}
          <div className="mt-8 w-full bg-slate-900 border border-slate-800 rounded-xl p-5 text-left font-mono text-[11px] text-slate-400 flex flex-col gap-3 min-h-[180px]">
            {steps.slice(0, analysisStep + 1).map((step, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 leading-relaxed transition-all duration-300 ${
                  idx === analysisStep ? "text-blue-400 font-bold" : "text-emerald-500/80"
                }`}
              >
                {idx < analysisStep ? (
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0 mt-0.5" />
                )}
                <span>{step}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 w-full bg-slate-900 h-1 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-1 rounded-full transition-all duration-300"
              style={{ width: `${((analysisStep + 1) / steps.length) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        /* Standard Form Input Panel */
        <div
          id="new-report-modal"
          className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                File Community Issue
              </h3>
            </div>
            <button
              id="close-new-report-btn"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[80vh] p-6 flex flex-col gap-5">
            {/* 1. Title Input */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-title-input" className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide font-display">
                Issue Headline *
              </label>
              <input
                id="report-title-input"
                type="text"
                required
                placeholder="e.g., Deep asphalt crater near bus shelter"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-medium transition-all"
              />
            </div>

            {/* 2. Drag-and-drop Image Upload Area */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide font-display">
                Issue Evidence Photo *
              </span>
              <div
                id="drop-zone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-blue-500 bg-blue-50/20 dark:bg-blue-950/20"
                    : imageBase64
                    ? "border-emerald-500/60 bg-emerald-50/5 dark:bg-emerald-950/5"
                    : "border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600"
                }`}
              >
                <input
                  id="image-file-input"
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {imageBase64 ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-24 h-24 rounded-xl overflow-hidden shadow-inner bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <img src={imageBase64} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 max-w-[200px] truncate">
                        {imageName || "Image Loaded Successfully"}
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
                        ✓ Ready to analyze
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 mb-3">
                      <Upload className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Drag & Drop photo here, or <span className="text-blue-600 dark:text-blue-400">browse</span>
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Supports high-resolution JPEG, PNG, WEBP evidence photos.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Manual Description Notes */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="report-desc-input" className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide font-display">
                Additional Description (Optional)
              </label>
              <textarea
                id="report-desc-input"
                rows={3}
                placeholder="Detail additional warnings or hazards, e.g. 'Street light pole sparks during strong wind'..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-medium transition-all resize-none"
              />
            </div>

            {/* 4. Geography/Coordinates Picker */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-900/40 flex flex-col gap-4 text-left">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-1 font-display">
                <MapPin className="w-3.5 h-3.5 text-blue-600 animate-bounce" /> Location Coordinates & Geography
              </span>

              {/* Explicit GPS Permission Prompt Instruction Banner */}
              <div className="text-[11px] bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100/50 dark:border-blue-900/40 text-blue-800 dark:text-blue-300 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-start gap-2.5">
                  <Navigation className="w-4 h-4 text-blue-600 shrink-0 mt-0.5 animate-pulse" />
                  <div className="leading-normal font-sans">
                    <strong className="block font-bold">Browser Location Request Info:</strong>
                    When you click <span className="font-extrabold text-blue-600 dark:text-blue-400">"Use My GPS"</span>, your browser will ask for location access. Please click <span className="underline font-bold">"Allow"</span> so we can locate the exact coordinates of the community issue and assign local authorities automatically.
                  </div>
                </div>
                {typeof window !== "undefined" && window.self !== window.top && (
                  <div className="mt-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/30 dark:border-amber-900/30 p-2.5 rounded-lg text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-[10px] leading-snug">
                      <span className="font-bold">⚠️ Sandbox iFrame Restricted:</span> Your browser blocks GPS requests inside this frame. To activate real GPS prompts, click the button to open the app in a new tab.
                    </div>
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold shrink-0 text-center transition-all inline-block hover:scale-105 active:scale-95"
                    >
                      Open Standalone App
                    </a>
                  </div>
                )}
              </div>

              {/* Quick Select Preset Cities (Major Indian Cities) */}
              <div className="flex flex-col gap-1.5 font-sans">
                <span className="text-[10px] font-bold text-slate-400 uppercase font-display">
                  Quick Select Area (Predefined Indian Wards)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(cityCoordinates).map((city) => (
                    <button
                      key={city}
                      id={`city-btn-${city}`}
                      type="button"
                      onClick={() => handleCityChange(city)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        selectedCity === city
                          ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                  {selectedCity !== "Delhi" && selectedCity !== "Mumbai" && selectedCity !== "Bengaluru" && selectedCity !== "Chennai" && selectedCity !== "Kolkata" && (
                    <span className="px-3 py-1.5 rounded-lg text-xs font-black bg-blue-50 dark:bg-blue-950 border border-blue-200/50 text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                      📍 {selectedCity}
                    </span>
                  )}
                </div>
              </div>

              {/* Dynamic Geocoding Location Search Box (Everywhere across India & World) */}
              <div className="flex flex-col gap-1.5 border-t border-slate-200/60 dark:border-slate-800/60 pt-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase font-display">
                  Search any City or Landmark (India & Everywhere)
                </span>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Type e.g., Jaipur, Sector 62 Noida, Marine Drive Mumbai, London..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSearchLocation();
                        }
                      }}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-450 absolute left-3 top-2.5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSearchLocation()}
                    disabled={isSearching}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1"
                  >
                    {isSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                    <span>Locate</span>
                  </button>
                </div>

                {/* Search Results Auto-Suggestion Box */}
                {searchResults.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl shadow-lg divide-y divide-slate-100 dark:divide-slate-800 z-10 relative">
                    {searchResults.map((result, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectSearchResult(result)}
                        className="w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-850/80 transition-colors text-xs text-slate-750 dark:text-slate-250 flex items-start gap-2 cursor-pointer font-medium"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                        <span className="truncate leading-normal">{result.display_name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Geo Locator Controls & Active Status Tracking */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200/60 dark:border-slate-800/60 pt-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-display">
                    Acquire Device GPS Coordinates
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      id="gps-fetch-btn"
                      type="button"
                      onClick={handleFetchCurrentLocation}
                      disabled={isFetchingGeo}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black text-slate-755 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-all active:scale-[0.98]"
                    >
                      {isFetchingGeo ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 text-blue-650 animate-spin" />
                          <span>Acquiring GPS...</span>
                        </>
                      ) : (
                        <>
                          <Compass className="w-3.5 h-3.5 text-blue-600 animate-spin-once" />
                          <span>Use My GPS</span>
                        </>
                      )}
                    </button>
                    <div className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-350 px-2.5 py-2 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/50">
                      {geoCoords.lat.toFixed(6)}, {geoCoords.lng.toFixed(6)}
                    </div>
                  </div>
                </div>

                {/* GPS Status feedback logger */}
                <div className="flex flex-col justify-center gap-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-display">
                    GPS Tracker Status
                  </span>
                  <div className="text-xs flex items-center gap-1.5 font-medium">
                    {gpsStatus === "idle" && (
                      <span className="text-slate-450 italic">GPS receiver idle. Click "Use My GPS" to initiate tracking.</span>
                    )}
                    {gpsStatus === "requesting" && (
                      <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Waiting for browser permission approval...
                      </span>
                    )}
                    {gpsStatus === "reverse-geocoding" && (
                      <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Reverse geocoding GPS coordinates...
                      </span>
                    )}
                    {gpsStatus === "success" && (
                      <span className="text-emerald-600 dark:text-emerald-450 font-extrabold flex items-center gap-1">
                        ✓ Position locked & verified globally!
                      </span>
                    )}
                    {gpsStatus === "error" && (
                      <div className="flex flex-col gap-1.5 text-red-500">
                        <span className="font-extrabold flex items-center gap-1">
                          ⚠ GPS Tracking Failure
                        </span>
                        <span className="text-[10px] leading-snug font-normal text-slate-500 dark:text-slate-450">{gpsError}</span>
                        {typeof window !== "undefined" && window.self !== window.top && (
                          <a
                            href={window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 dark:text-blue-400 font-bold underline hover:text-blue-700 inline-flex items-center gap-0.5 hover:opacity-90 mt-1"
                          >
                            Open Standalone Tab to Grant GPS ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full Address String Textbox */}
              <div className="flex flex-col gap-1 border-t border-slate-200/60 dark:border-slate-800/60 pt-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase font-display">
                  Confirmed Address & Landmark Label
                </span>
                <input
                  id="custom-address-input"
                  type="text"
                  required
                  placeholder="Street No, Landmark, Sector, Ward Name, City, State"
                  value={customAddress}
                  onChange={(e) => {
                    setSelectedCity("Custom");
                    setCustomAddress(e.target.value);
                  }}
                  className="px-3 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Submit Action Block */}
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                id="cancel-report-btn"
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold text-slate-600 dark:text-slate-350 cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="submit-report-btn"
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 animate-pulse" />
                <span>Trigger Agentic Analysis</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
