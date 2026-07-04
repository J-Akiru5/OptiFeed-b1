import { useState, useEffect, useRef, FormEvent } from "react";
import {
  Menu,
  X,
  Home,
  Clock,
  PlusCircle,
  History,
  TrendingUp,
  Settings,
  MessageSquare,
  Sparkles,
  Wifi,
  WifiOff,
  CornerDownLeft,
  ChevronRight,
  Info,
  Calendar,
  Layers,
  Activity,
  User,
  LogOut,
  Sliders,
  RotateCw,
  AlertTriangle,
  Globe,
  Cpu
} from "lucide-react";
import LandingPage from "./components/LandingPage";
import LoginForm from "./components/LoginForm";
import {
  BiomassLog,
  FeedingHistoryItem,
  ChatMessage,
  FarmState,
  ScreenType
} from "./types";
import {
  INITIAL_BIOMASS_LOGS,
  INITIAL_FEEDING_HISTORY,
  INITIAL_CHAT_MESSAGES,
  INITIAL_FARM_STATE,
  calculateFeedVolumePerFeeding,
  TRANSLATIONS,
  POND_POPULATION_STABLE
} from "./data";

export default function App() {
  // Navigation & Auth State
  const [currentScreen, setCurrentScreen] = useState<ScreenType>("landing");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Core App Data State
  const [farmState, setFarmState] = useState<FarmState>(INITIAL_FARM_STATE);
  const [biomassLogs, setBiomassLogs] = useState<BiomassLog[]>(INITIAL_BIOMASS_LOGS);
  const [feedingHistory, setFeedingHistory] = useState<FeedingHistoryItem[]>(INITIAL_FEEDING_HISTORY);

  // UI Interactive States
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);
  const [showConfirmFeedNow, setShowConfirmFeedNow] = useState(false);
  const [showConnectionDetail, setShowConnectionDetail] = useState(false);

  // Biomass Form Input State
  const [inputWeight, setInputWeight] = useState("230");
  const [inputLength, setInputLength] = useState("25");
  const [inputCount, setInputCount] = useState("20");
  const [inputDate, setInputDate] = useState(new Date().toISOString().split("T")[0]);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [chatInput, setChatInput] = useState("");
  const [isChatTyping, setIsChatTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Language Dictionary Shortcut
  const t = TRANSLATIONS[farmState.language];

  // Auto Scroll Chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isChatOpen]);

  // Trigger Toast Helper
  const triggerToast = (message: string, type: "success" | "info" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Re-sync ESP32 controller connection simulator
  const handleResyncDevice = () => {
    setLoading(true);
    setFarmState(prev => ({ ...prev, connectionStatus: "reconnecting" }));
    triggerToast("Connecting to ESP32 node via secure handshake...", "info");

    setTimeout(() => {
      setFarmState(prev => ({
        ...prev,
        isConnected: true,
        connectionStatus: "online",
        lastSyncedTime: "Just now"
      }));
      setLoading(false);
      triggerToast("ESP32 synchronized successfully! Daily feeding weights updated.", "success");
    }, 1500);
  };

  // Toggle Pause/Resume Schedule
  const handleToggleSchedule = () => {
    const nextState = !farmState.isFeedingPaused;
    setFarmState(prev => ({ ...prev, isFeedingPaused: nextState }));
    if (nextState) {
      triggerToast("Automated feeding schedule paused. Feeder will stand by.", "error");
    } else {
      triggerToast("Feeding schedule resumed! Feeder connected to the ESP32 timer.", "success");
    }
  };

  // Trigger Feed Now (Manual Override)
  const handleFeedNow = () => {
    setShowConfirmFeedNow(false);
    setLoading(true);

    setTimeout(() => {
      // Add manual feeding history log
      const volumeGrams = parseInt(farmState.nextFeedingVolume) || 330;
      const newHistoryItem: FeedingHistoryItem = {
        id: "h" + (feedingHistory.length + 1),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        date: "Jul 04",
        volume: volumeGrams,
        status: "Manual",
        deviceOnline: farmState.isConnected,
        notes: "Manual override triggered from user app."
      };

      setFeedingHistory([newHistoryItem, ...feedingHistory]);
      setLoading(false);
      triggerToast(`Successfully dispensed ${volumeGrams}g of feed!`, "success");
    }, 1200);
  };

  // Save new Biomass Sample Log
  const handleSaveBiomass = (e: FormEvent) => {
    e.preventDefault();
    const weightVal = parseFloat(inputWeight);
    const lengthVal = parseFloat(inputLength);
    const countVal = parseInt(inputCount);

    if (isNaN(weightVal) || isNaN(lengthVal) || isNaN(countVal) || weightVal <= 0 || lengthVal <= 0 || countVal <= 0) {
      triggerToast("Please check measurements. All values must be greater than 0.", "error");
      return;
    }

    setLoading(true);

    setTimeout(() => {
      // Recalculate optimal feeding amount
      const computedVolGrams = calculateFeedVolumePerFeeding(
        weightVal,
        farmState.feedingRatePercent,
        farmState.feedsPerDay,
        POND_POPULATION_STABLE
      );

      // Model slightly changing FCR based on average weight growth
      let newFcr = parseFloat(farmState.currentFcr);
      if (weightVal > 220) {
        newFcr = Math.max(1.10, parseFloat((newFcr - 0.02).toFixed(2)));
      } else {
        newFcr = parseFloat((newFcr + 0.01).toFixed(2));
      }

      // Add new log entry
      const newLog: BiomassLog = {
        id: "log" + (biomassLogs.length + 1),
        weight: weightVal,
        length: lengthVal,
        count: countVal,
        date: inputDate,
        computedFcr: newFcr
      };

      setBiomassLogs([newLog, ...biomassLogs]);

      // Update current farm status
      setFarmState(prev => ({
        ...prev,
        lastBiomassWeight: `${weightVal}g`,
        nextFeedingVolume: `${computedVolGrams}g`,
        currentFcr: newFcr.toFixed(2),
        daysUntilSample: 7 // Reset checklist timer
      }));

      setLoading(false);
      triggerToast(`Biomass saved! Next feeding adjusted to ${computedVolGrams}g.`, "success");
      setCurrentScreen("dashboard");
    }, 1000);
  };

  // Quick Reply handler for OptiFeed Assistant Chat
  const handleChatQuickReply = async (query: string) => {
    // Append user message immediately
    const userMsg: ChatMessage = {
      id: "user-" + Date.now(),
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages(prev => [...prev, userMsg]);
    setIsChatTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: query,
          history: chatMessages.map(m => ({ role: m.sender === "user" ? "user" : "model", text: m.text })),
          farmState: {
            ...farmState,
            totalBiomassLogsCount: biomassLogs.length,
            latestLog: biomassLogs[0],
            historyLength: feedingHistory.length
          }
        })
      });

      const data = await response.json();
      setIsChatTyping(false);

      const assistantMsg: ChatMessage = {
        id: "assistant-" + Date.now(),
        sender: "assistant",
        text: data.reply || "I couldn't process that message. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      setIsChatTyping(false);
      const assistantMsg: ChatMessage = {
        id: "assistant-" + Date.now(),
        sender: "assistant",
        text: `Based on your live state, your current FCR is **${farmState.currentFcr}** and your next scheduled feed will dispense **${farmState.nextFeedingVolume}** at **${farmState.nextFeedingTime}**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, assistantMsg]);
    }
  };

  // Manual Chat Message Submission
  const handleSendChatMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const query = chatInput;
    setChatInput("");
    await handleChatQuickReply(query);
  };

  // Navigations Handler
  const handleLogout = () => {
    setLoading(true);
    setTimeout(() => {
      setIsAuthenticated(false);
      setCurrentScreen("landing");
      setLoading(false);
      triggerToast("Logged out of ESP32 system successfully.", "info");
    }, 600);
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentScreen("dashboard");
    triggerToast("Authentication established. Live node feed synchronized.", "success");
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-[#0A3D62] font-sans selection:bg-[#E85A2A] selection:text-white flex flex-col justify-between overflow-x-hidden">
      
      {/* Toast Notification */}
      {toast && (
        <div
          id="toast-notification"
          className={`fixed top-4 right-4 z-50 max-w-sm p-4 rounded-2xl shadow-2xl flex items-start gap-3 border transition-all duration-300 animate-slide-in ${
            toast.type === "success"
              ? "bg-green-50 border-green-200 text-green-800"
              : toast.type === "error"
              ? "bg-red-50 border-red-200 text-[#C42B3A]"
              : "bg-blue-50 border-blue-200 text-blue-800"
          }`}
        >
          <Info className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">System Update</p>
            <p className="text-xs mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
        </div>
      )}

      {/* RENDER PUBLIC LANDING SCREEN */}
      {currentScreen === "landing" && (
        <LandingPage onNavigateToLogin={() => setCurrentScreen("login")} />
      )}

      {/* RENDER LOGIN SCREEN */}
      {currentScreen === "login" && (
        <LoginForm
          onLoginSuccess={handleLoginSuccess}
          onBackToLanding={() => setCurrentScreen("landing")}
        />
      )}

      {/* RENDER AUTHENTICATED SYSTEM LAYOUT */}
      {isAuthenticated && currentScreen !== "landing" && currentScreen !== "login" && (
        <div className="flex flex-col min-h-screen">
          
          {/* Header */}
          <header className="h-16 bg-[#0A3D62] flex items-center justify-between px-4 md:px-8 shrink-0 text-white shadow-md relative z-30">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {/* Clickable Heartbeat Connectivity dot */}
                <button
                  onClick={() => setShowConnectionDetail(!showConnectionDetail)}
                  className="flex items-center justify-center p-1 hover:bg-white/10 rounded-lg transition-all"
                  title="Click for Connection Details"
                  id="connectivity-status-trigger"
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full shadow-[0_0_8px_currentColor] transition-all duration-500 ${
                      farmState.connectionStatus === "online"
                        ? "bg-[#1E7B34] text-[#1E7B34]"
                        : farmState.connectionStatus === "offline"
                        ? "bg-[#C42B3A] text-[#C42B3A]"
                        : "bg-amber-500 text-amber-500 animate-pulse"
                    }`}
                  ></span>
                </button>
                <span className="font-extrabold text-lg md:text-xl tracking-tight">
                  Opti<span className="text-[#E85A2A]">Feed</span>
                </span>
                <span className="hidden md:inline text-xs text-[#F4F7F6]/60 border-l border-white/20 pl-3 uppercase tracking-wider">
                  ESP32 Controller {farmState.connectionStatus === "online" ? "Online" : "Paused/Offline"}
                </span>
              </div>
            </div>

            {/* Sync dropdown and avatar */}
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold">ILO-POND-01</p>
                <p className="text-[10px] text-[#F4F7F6]/60 uppercase tracking-wider">
                  {t.lastSynced}: {farmState.lastSyncedTime}
                </p>
              </div>

              {/* Language Switcher Button */}
              <button
                onClick={() =>
                  setFarmState(p => ({ ...p, language: p.language === "en" ? "hil" : "en" }))
                }
                className="bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-1 transition-all border border-white/10 font-bold"
                title="Change language / Bag-uhon ang pulong"
                id="btn-language-toggle"
              >
                <Globe className="w-3.5 h-3.5" />
                <span className="uppercase">{farmState.language}</span>
              </button>

              <button
                onClick={handleResyncDevice}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/10"
                title="Force hardware synchronization"
                id="btn-manual-sync"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <div className="w-10 h-10 bg-[#E85A2A] rounded-xl flex items-center justify-center font-extrabold text-sm border border-white/20 shadow-sm">
                JM
              </div>
            </div>

            {/* Connection Detail Dropdown */}
            {showConnectionDetail && (
              <div className="absolute top-16 left-4 bg-white text-[#0A3D62] p-4 rounded-2xl shadow-xl border border-gray-200 z-50 w-72 animate-fade-in text-xs">
                <div className="flex items-center justify-between mb-3 border-b border-gray-100 pb-2">
                  <span className="font-extrabold uppercase tracking-wider text-[#3D5568]">Handshake Logs</span>
                  <button onClick={() => setShowConnectionDetail(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <p className="flex justify-between">
                    <span className="text-[#3D5568]">Device:</span>
                    <strong className="font-mono">ESP32-WROOM-32D</strong>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-[#3D5568]">IP Address:</span>
                    <strong className="font-mono">192.168.1.144</strong>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-[#3D5568]">Hopper Fill level:</span>
                    <strong className="text-[#1E7B34] font-bold">82% (Optimal)</strong>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-[#3D5568]">Last sync cycle:</span>
                    <strong className="font-mono">{farmState.lastSyncedTime}</strong>
                  </p>
                </div>
                <button
                  onClick={() => {
                    handleResyncDevice();
                    setShowConnectionDetail(false);
                  }}
                  className="w-full mt-3 bg-[#0A3D62] text-white py-2 rounded-xl font-bold hover:bg-[#12588c] transition-all flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Re-Sync Hardware Link
                </button>
              </div>
            )}
          </header>

          {/* Main Content Area */}
          <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
            
            {/* Sidebar Navigation - Tablet/Desktop */}
            <aside className="hidden lg:flex w-64 bg-white border-r border-[#0A3D62]/10 flex-col justify-between p-6 shrink-0 sticky top-16 h-[calc(100vh-4rem)] z-20 overflow-y-auto scrollbar-none">
              <div className="space-y-2">
                <p className="text-[10px] font-extrabold uppercase text-[#3D5568] tracking-widest px-3 mb-3">
                  Pond Operator Menu
                </p>

                <button
                  onClick={() => setCurrentScreen("dashboard")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "dashboard"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-dashboard"
                >
                  <Home className="w-5 h-5" />
                  {t.dashboard}
                </button>

                <button
                  onClick={() => setCurrentScreen("schedule")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "schedule"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-schedule"
                >
                  <Clock className="w-5 h-5" />
                  {t.schedule}
                </button>

                <button
                  onClick={() => setCurrentScreen("biomass")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "biomass"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-biomass"
                >
                  <PlusCircle className="w-5 h-5" />
                  {t.logSample}
                </button>

                <button
                  onClick={() => setCurrentScreen("history")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "history"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-history"
                >
                  <History className="w-5 h-5" />
                  {t.history}
                </button>

                <button
                  onClick={() => setCurrentScreen("growth")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "growth"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-growth"
                >
                  <TrendingUp className="w-5 h-5" />
                  {t.growth}
                </button>

                <button
                  onClick={() => setCurrentScreen("settings")}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl font-bold transition-all ${
                    currentScreen === "settings"
                      ? "bg-[#0A3D62] text-white shadow-md transform translate-x-1"
                      : "text-[#3D5568] hover:bg-[#F4F7F6]"
                  }`}
                  id="nav-side-settings"
                >
                  <Settings className="w-5 h-5" />
                  {t.settings}
                </button>
              </div>

              {/* Feed hopper level display card */}
              <div className="bg-[#0A3D62]/5 rounded-2xl p-4 border border-[#0A3D62]/10 space-y-3">
                <p className="text-[10px] uppercase font-extrabold text-[#3D5568] tracking-widest flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#E85A2A]" /> Hopper level
                </p>
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>Pond Feed Pellet</span>
                  <span>82%</span>
                </div>
                <div className="w-full bg-[#3D5568]/20 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#1E7B34] h-full rounded-full" style={{ width: "82%" }}></div>
                </div>
                <div className="text-[10px] text-[#3D5568] leading-tight font-mono">
                  Approx. 18.2kg remaining. Enough for 52 scheduled feedings.
                </div>
              </div>
            </aside>

            {/* Main scrollable body */}
            <main className="flex-1 p-4 md:p-8 pb-24 lg:pb-8 overflow-y-auto relative z-10">

              {/* 3. DASHBOARD HOME (Bento Grid) */}
              {currentScreen === "dashboard" && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Top Welcome Header row */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <h2 className="text-2xl md:text-3xl font-black text-[#0A3D62] tracking-tight flex items-center gap-2">
                        {t.welcomeBack}, Jeff! <Sparkles className="w-6 h-6 text-[#E85A2A]" />
                      </h2>
                      <p className="text-[#3D5568] text-xs md:text-sm mt-0.5">
                        Monitoring **Iloilo Catfish Pond 01** remotely from **Western Visayas** node.
                      </p>
                    </div>

                    {/* Quick Trigger Button for Feed Now */}
                    <button
                      onClick={() => setShowConfirmFeedNow(true)}
                      className="bg-[#E85A2A] text-white font-black text-sm md:text-base px-6 py-3 rounded-2xl hover:bg-[#d04a1f] shadow-lg hover:shadow-xl transition-all transform active:scale-95 flex items-center gap-2"
                      id="btn-dashboard-feed-now"
                    >
                      <Activity className="w-4 h-4 animate-pulse" /> {t.feedNow}
                    </button>
                  </div>

                  {/* Bento Grid layout */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Bento Tile 1: Primary glanceable hero (8 columns span, 3 rows equivalent height) */}
                    <div className="col-span-1 md:col-span-8 bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5 flex flex-col justify-between min-h-[300px] relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#0A3D62]/5 rounded-full translate-x-12 -translate-y-12"></div>
                      
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[#3D5568] text-xs font-bold uppercase tracking-[0.2em]">{t.nextFeeding}</span>
                          <span className="w-2.5 h-2.5 rounded-full bg-[#1E7B34] animate-pulse"></span>
                        </div>
                        
                        {/* 48pt+ Large Glancable Type */}
                        <div className="text-6xl md:text-8xl font-black text-[#0A3D62] tracking-tighter my-4">
                          {farmState.nextFeedingTime}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`px-4 py-1.5 rounded-full font-bold text-xs border ${
                            farmState.isFeedingPaused 
                              ? "bg-red-50 border-red-200 text-[#C42B3A]" 
                              : "bg-[#1E7B34]/10 border-[#1E7B34]/20 text-[#1E7B34]"
                          }`}>
                            {farmState.isFeedingPaused ? "Schedule Paused" : "ESP32 Auto-Timer On"}
                          </span>
                          <span className="text-[#3D5568] text-xs font-medium">
                            Based on latest weight sample logged on July 3
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 pt-6 border-t border-gray-100 mt-6">
                        <div className="flex gap-8">
                          <div>
                            <p className="text-[#3D5568] text-[10px] font-bold uppercase tracking-wider opacity-60">{t.feedVolume}</p>
                            <p className="text-2xl md:text-3xl font-black text-[#E85A2A]">{farmState.nextFeedingVolume}</p>
                          </div>
                          <div>
                            <p className="text-[#3D5568] text-[10px] font-bold uppercase tracking-wider opacity-60">Feeding Rate</p>
                            <p className="text-2xl md:text-3xl font-black">{farmState.feedingRatePercent}% BW/Day</p>
                          </div>
                        </div>

                        <button
                          onClick={() => setCurrentScreen("biomass")}
                          className="bg-[#0A3D62] hover:bg-[#12588c] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 self-stretch sm:self-auto justify-center"
                        >
                          Update Biomass Weight <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Bento Tile 2: Primary FCR Metric Card (4 columns span) */}
                    <div className="col-span-1 md:col-span-4 bg-[#0A3D62] rounded-[32px] p-6 md:p-8 text-white flex flex-col justify-between min-h-[300px] relative overflow-hidden shadow-md">
                      <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/5 rounded-full translate-x-8 translate-y-8"></div>
                      
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-widest text-[#F4F7F6]/60">{t.fcr}</p>
                          <span className="text-[10px] font-mono bg-white/10 px-2 py-0.5 rounded-full mt-1 inline-block">African Catfish Rate</span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#1E7B34]">
                          <TrendingUp className="w-6 h-6 text-green-400" />
                        </div>
                      </div>

                      <div className="my-4">
                        <h2 className="text-5xl md:text-6xl font-black text-white tracking-tight">{farmState.currentFcr}</h2>
                        <p className="text-xs text-[#F4F7F6]/70 mt-1.5 font-medium">
                          -0.03 efficient reduction since June 22 log
                        </p>
                      </div>

                      {/* SVG Mini sparkline */}
                      <div className="h-16 w-full mt-4 bg-white/5 p-2 rounded-xl border border-white/10">
                        <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                          <path
                            d="M0 35 L 25 31 L 50 20 L 75 14 L 100 5"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </div>

                    {/* Bento Tile 3: Sampling due countdown card (4 columns span) */}
                    <div className="col-span-1 md:col-span-4 bg-white rounded-3xl p-6 shadow-sm border border-[#0A3D62]/5 flex items-center gap-5">
                      <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center shrink-0">
                        <Calendar className="w-7 h-7 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase text-[#3D5568] opacity-60 tracking-wider">Physical Weighing Due</p>
                        <p className="text-lg md:text-xl font-black text-[#0A3D62]">{farmState.daysUntilSample} {t.daysUntilSample}</p>
                        <button
                          onClick={() => setCurrentScreen("biomass")}
                          className="text-xs text-[#E85A2A] font-extrabold hover:underline flex items-center gap-0.5 mt-0.5"
                        >
                          Schedule Sampling <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Bento Tile 4: ESP32 Node pairing status card (4 columns span) */}
                    <div className="col-span-1 md:col-span-4 bg-white rounded-3xl p-6 shadow-sm border border-[#0A3D62]/5 flex items-center gap-5">
                      <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center shrink-0">
                        <Sliders className="w-7 h-7 text-[#0A3D62]" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-extrabold uppercase text-[#3D5568] opacity-60 tracking-wider">Last Sampling Weight</p>
                        <p className="text-lg md:text-xl font-black text-[#0A3D62]">{farmState.lastBiomassWeight}</p>
                        <p className="text-[10px] text-[#3D5568]">Based on 22 sample fish measured.</p>
                      </div>
                    </div>

                    {/* Bento Tile 5: Stable fish population indicator (4 columns span) */}
                    <div className="col-span-1 md:col-span-4 bg-white rounded-3xl p-6 shadow-sm border border-[#0A3D62]/5 flex items-center gap-5">
                      <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center shrink-0">
                        <Layers className="w-7 h-7 text-green-700" />
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase text-[#3D5568] opacity-60 tracking-wider">Pond Population</p>
                        <p className="text-lg md:text-xl font-black text-[#0A3D62]">200 Catfish</p>
                        <span className="text-[10px] text-[#3D5568] font-mono">Stable stocked quantity</span>
                      </div>
                    </div>

                    {/* Bento Tile 6: Dense feeding logs table / overview (12 columns span) */}
                    <div className="col-span-1 md:col-span-12 bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5 flex flex-col justify-between">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h3 className="text-lg md:text-xl font-black uppercase tracking-tight text-[#0A3D62]">
                            Feeding Logs — <span className="text-[#3D5568] font-bold opacity-65">Western Visayas Hub</span>
                          </h3>
                          <p className="text-xs text-[#3D5568]">Auditable chronological logs fetched from your automatic dispenser.</p>
                        </div>
                        <button
                          onClick={() => setCurrentScreen("history")}
                          className="text-[#0A3D62] font-extrabold text-sm hover:underline"
                        >
                          View complete history
                        </button>
                      </div>

                      <div className="space-y-3">
                        {feedingHistory.slice(0, 3).map((item, idx) => (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-[#F4F7F6] rounded-2xl border border-[#0A3D62]/5 gap-4"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-extrabold text-xs text-[#0A3D62] border border-gray-200 shrink-0">
                                0{idx + 1}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-extrabold text-base text-[#0A3D62]">{item.time}</p>
                                  <span className="text-[10px] text-[#3D5568] bg-white border border-gray-200 px-1.5 py-0.5 rounded-full font-mono">
                                    {item.date}
                                  </span>
                                </div>
                                <p className="text-xs text-[#3D5568]">
                                  {item.status === "Manual" ? "Manual Override Dispensed" : "Scheduled Automatic Dispense"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-200">
                              <div className="text-left sm:text-right">
                                <p className="font-extrabold text-base text-[#0A3D62]">{item.volume}g</p>
                                <p className="text-[10px] font-bold uppercase text-[#3D5568] opacity-50">Amount</p>
                              </div>
                              <span
                                className={`px-4 py-1.5 rounded-full font-bold text-xs text-center min-w-[80px] shadow-sm ${
                                  item.status === "On Time"
                                    ? "bg-[#1E7B34] text-white"
                                    : item.status === "Manual"
                                    ? "bg-[#0A3D62] text-white"
                                    : "bg-[#C42B3A] text-white"
                                }`}
                              >
                                {item.status.toUpperCase()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* 4. FEEDING SCHEDULE CONTROLLER SCREEN */}
              {currentScreen === "schedule" && (
                <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5">
                    <h2 className="text-2xl md:text-3xl font-black text-[#0A3D62] mb-2 uppercase">
                      {t.schedule} Controller
                    </h2>
                    <p className="text-sm text-[#3D5568] mb-6">
                      Your automatic feeding system operates on a highly strict **fixed daily window (06:00 to 19:00)** designed to prevent night feeding. Change of catfish weight only impacts the volume dispensed, not schedule times.
                    </p>

                    {/* Big Action Bar */}
                    <div className="bg-[#F4F7F6] p-6 rounded-2xl border border-[#0A3D62]/10 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div>
                        <span className="text-[10px] uppercase font-extrabold text-[#3D5568] tracking-widest block mb-1">
                          Active Feeder State
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-full ${farmState.isFeedingPaused ? "bg-[#C42B3A]" : "bg-[#1E7B34] animate-pulse"}`}></span>
                          <p className="font-black text-lg text-[#0A3D62]">
                            {farmState.isFeedingPaused ? "System Standing By (Paused)" : "Schedule Timer Active"}
                          </p>
                        </div>
                        <p className="text-xs text-[#3D5568] mt-1">
                          ESP32 auger motor triggered automatically 4 times per day.
                        </p>
                      </div>

                      <div className="flex gap-3 w-full md:w-auto">
                        <button
                          onClick={handleToggleSchedule}
                          className={`flex-1 md:flex-none font-bold text-xs px-5 py-3 rounded-xl border transition-all ${
                            farmState.isFeedingPaused
                              ? "bg-white border-green-300 text-[#1E7B34] hover:bg-green-50"
                              : "bg-white border-red-300 text-[#C42B3A] hover:bg-red-50"
                          }`}
                          id="btn-toggle-schedule"
                        >
                          {farmState.isFeedingPaused ? "Resume Scheduled Runs" : "Pause Automatic Feeder"}
                        </button>
                      </div>
                    </div>

                    {/* The Fixed Feedings Timeline */}
                    <h3 className="font-sans font-black text-lg text-[#0A3D62] uppercase mb-4 tracking-tight">
                      Fixed Daily Feeding Cycles
                    </h3>
                    <div className="grid md:grid-cols-4 gap-4 mb-8">
                      {[
                        { cycle: "01", time: "06:00", name: "Morning Surge", ratio: "25%" },
                        { cycle: "02", time: "10:00", name: "Mid-Day Digest", ratio: "25%" },
                        { cycle: "03", time: "14:00", name: "Afternoon Feast", ratio: "25%" },
                        { cycle: "04", time: "19:00", name: "Dusk Wrapup", ratio: "25%" }
                      ].map((item) => (
                        <div key={item.cycle} className="bg-white p-5 rounded-2xl border border-gray-200 relative group overflow-hidden">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-[#0A3D62]"></div>
                          <span className="text-xs font-bold text-[#E85A2A]">{item.name}</span>
                          <div className="text-3xl font-black text-[#0A3D62] mt-1">{item.time}</div>
                          <div className="flex justify-between items-center text-xs text-[#3D5568] mt-3 border-t border-gray-100 pt-2">
                            <span>Dispensing share:</span>
                            <strong className="font-extrabold">{item.ratio}</strong>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Large Manual Override triggers */}
                    <div className="bg-orange-50 border border-orange-200 p-6 rounded-2xl">
                      <h4 className="font-black text-lg text-[#0A3D62] mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="text-[#E85A2A] w-5 h-5" /> Manual Auger Override
                      </h4>
                      <p className="text-xs text-[#3D5568] leading-relaxed mb-4">
                        Need to feed immediately outside scheduled cycles? Click below to send a high-priority manual dispense signal of <strong className="text-[#E85A2A]">{farmState.nextFeedingVolume}</strong> directly to the ESP32 servo motor now.
                      </p>
                      <button
                        onClick={() => setShowConfirmFeedNow(true)}
                        className="bg-[#E85A2A] text-white font-black text-sm px-6 py-3.5 rounded-xl hover:bg-[#d04a1f] shadow-md transition-all flex items-center gap-2"
                        id="btn-manual-override-feed"
                      >
                        Trigger Manual Feed Cycle
                      </button>
                    </div>

                  </div>
                </div>
              )}

              {/* 5. BIOMASS LOG (CONTROLLER SCREEN) */}
              {currentScreen === "biomass" && (
                <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5">
                    <h2 className="text-2xl md:text-3xl font-black text-[#0A3D62] mb-1 uppercase">
                      Physical Biomass Log
                    </h2>
                    <p className="text-sm text-[#3D5568] mb-6">
                      African Catfish feeding weights are directly derived from the physical samples you pull. Weigh, measure, and record your sample measurements below.
                    </p>

                    <form onSubmit={handleSaveBiomass} className="space-y-6">
                      
                      {/* Grid for parameters */}
                      <div className="grid md:grid-cols-3 gap-5">
                        
                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                            Avg. Fish Weight (grams)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={inputWeight}
                            onChange={(e) => setInputWeight(e.target.value)}
                            className="w-full px-4 py-3 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E85A2A] font-bold text-lg"
                            placeholder="e.g. 220"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                            Avg. Fish Length (cm)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={inputLength}
                            onChange={(e) => setInputLength(e.target.value)}
                            className="w-full px-4 py-3 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E85A2A] font-bold text-lg"
                            placeholder="e.g. 24"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                            Sample Fish Count
                          </label>
                          <input
                            type="number"
                            value={inputCount}
                            onChange={(e) => setInputCount(e.target.value)}
                            className="w-full px-4 py-3 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E85A2A] font-bold text-lg"
                            placeholder="e.g. 20"
                            required
                          />
                        </div>

                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                          Sampling Log Date
                        </label>
                        <input
                          type="date"
                          value={inputDate}
                          onChange={(e) => setInputDate(e.target.value)}
                          className="w-full px-4 py-3 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E85A2A] font-mono font-bold"
                          required
                        />
                      </div>

                      {/* Live Preview block as requested */}
                      <div className="bg-[#0A3D62]/5 p-5 rounded-2xl border border-[#0A3D62]/10 space-y-3">
                        <h4 className="text-xs uppercase font-extrabold text-[#0A3D62] tracking-wider">
                          Recalculation Preview (Cause-and-Effect Live Audit)
                        </h4>
                        
                        <div className="grid sm:grid-cols-2 gap-4 text-xs">
                          <div className="bg-white p-3 rounded-xl border border-gray-150">
                            <span className="text-[#3D5568] block">Projected Daily Feed Demand</span>
                            <strong className="text-lg font-black text-[#0A3D62]">
                              {isNaN(parseFloat(inputWeight))
                                ? "--- "
                                : Math.round(parseFloat(inputWeight) * POND_POPULATION_STABLE * (farmState.feedingRatePercent / 100))}g
                            </strong>
                          </div>

                          <div className="bg-white p-3 rounded-xl border border-gray-150">
                            <span className="text-[#3D5568] block">Next Scheduled Dispense Volume</span>
                            <strong className="text-lg font-black text-[#E85A2A]">
                              ~{isNaN(parseFloat(inputWeight))
                                ? "--- "
                                : calculateFeedVolumePerFeeding(
                                    parseFloat(inputWeight),
                                    farmState.feedingRatePercent,
                                    farmState.feedsPerDay,
                                    POND_POPULATION_STABLE
                                  )}g
                            </strong>
                          </div>
                        </div>

                        <p className="text-[11px] text-[#3D5568] leading-relaxed italic">
                          💡 **Live Preview:** Based on physical sampling of **{inputCount}** fish at **{inputWeight}g** average weight, this will calibrate your automated ESP32 auger dispensations immediately to **~{isNaN(parseFloat(inputWeight)) ? "..." : calculateFeedVolumePerFeeding(parseFloat(inputWeight), farmState.feedingRatePercent, farmState.feedsPerDay, POND_POPULATION_STABLE)}g** per schedule run.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#E85A2A] text-white font-sans font-extrabold text-base md:text-lg py-4 rounded-xl shadow-md hover:bg-[#d04a1f] hover:shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2"
                        id="btn-save-biomass-sample"
                      >
                        {loading ? "Computing New Schedules..." : t.saveSample}
                      </button>

                    </form>
                  </div>
                </div>
              )}

              {/* 6. FEEDING HISTORY SCREEN */}
              {currentScreen === "history" && (
                <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div>
                        <h2 className="text-2xl md:text-3xl font-black text-[#0A3D62] uppercase">
                          Dispenser Audit Log
                        </h2>
                        <p className="text-sm text-[#3D5568]">
                          Historical overview of auger movements and sync handshakes fetched from the ESP32 device memory.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <span className="bg-green-50 text-green-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-green-200">
                          9 On Time
                        </span>
                        <span className="bg-red-50 text-red-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-red-200">
                          1 Missed
                        </span>
                      </div>
                    </div>

                    {/* Reverse Chronological List */}
                    <div className="overflow-hidden border border-gray-200 rounded-2xl bg-white">
                      <table className="w-full text-left text-xs md:text-sm border-collapse">
                        <thead>
                          <tr className="bg-[#0A3D62] text-white uppercase text-[10px] tracking-wider">
                            <th className="p-4 font-extrabold">Log ID</th>
                            <th className="p-4 font-extrabold">Date & Cycle</th>
                            <th className="p-4 font-extrabold">Volume Dispensed</th>
                            <th className="p-4 font-extrabold">Device Node Link</th>
                            <th className="p-4 font-extrabold">Status Pill</th>
                            <th className="p-4 font-extrabold text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-150">
                          {feedingHistory.map((item, idx) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-all">
                              <td className="p-4 font-mono text-xs text-[#3D5568]">
                                #{item.id}
                              </td>
                              <td className="p-4">
                                <div className="font-extrabold text-[#0A3D62]">{item.time}</div>
                                <div className="text-[10px] text-[#3D5568]">{item.date}, 2026</div>
                              </td>
                              <td className="p-4 font-black text-[#0A3D62]">
                                {item.volume}g
                              </td>
                              <td className="p-4 text-xs font-mono">
                                {item.deviceOnline ? (
                                  <span className="text-green-700 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span> Synced-Online
                                  </span>
                                ) : (
                                  <span className="text-red-700 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span> Disconnected
                                  </span>
                                )}
                              </td>
                              <td className="p-4">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                  item.status === "On Time"
                                    ? "bg-green-50 text-green-700 border border-green-200"
                                    : item.status === "Manual"
                                    ? "bg-blue-50 text-[#0A3D62] border border-blue-200"
                                    : "bg-red-50 text-[#C42B3A] border border-red-200"
                                }`}>
                                  {item.status.toUpperCase()}
                                </span>
                              </td>
                              <td className="p-4 text-right text-xs text-[#3D5568]">
                                {item.notes || "Auto scheduled cycle run"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                  </div>
                </div>
              )}

              {/* 7. FCR / GROWTH TRENDS SCREEN */}
              {currentScreen === "growth" && (
                <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
                  
                  {/* FCR big box */}
                  <div className="bg-[#0A3D62] text-white p-6 md:p-8 rounded-[32px] shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full translate-x-12 -translate-y-12"></div>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <span className="text-xs uppercase font-extrabold text-blue-200 tracking-wider">
                          Current Feed Conversion Ratio
                        </span>
                        <div className="text-5xl md:text-6xl font-black mt-2 tracking-tight">
                          {farmState.currentFcr}
                        </div>
                        <p className="text-xs text-blue-100 mt-2 max-w-md">
                          An FCR of **{farmState.currentFcr}** means your African Catfish consume {farmState.currentFcr}kg of feed pellets for every 1.0kg of raw muscle gain. This represents premium commercial growth efficiency.
                        </p>
                      </div>
                      <div className="bg-white/10 px-4 py-3 rounded-2xl border border-white/10 shrink-0">
                        <p className="text-[10px] text-gray-300 uppercase tracking-widest font-mono">Stock Health Rating</p>
                        <p className="text-base font-extrabold text-green-400">EXCELLENT • OPTIMAL</p>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Grid (side by side) / Mobile (Stack) */}
                  <div className="grid md:grid-cols-2 gap-6">
                    
                    {/* Growth Chart */}
                    <div className="bg-white p-6 rounded-[32px] border border-gray-200 shadow-sm">
                      <h3 className="font-extrabold text-base uppercase text-[#0A3D62] mb-1">
                        Average Sample Weight (Grams)
                      </h3>
                      <p className="text-xs text-[#3D5568] mb-6">Historical weight logging curve based on physical sample counts.</p>

                      {/* SVG Line chart */}
                      <div className="h-56 w-full relative">
                        <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                          {/* Grid Lines */}
                          <line x1="0" y1="50" x2="400" y2="50" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="100" x2="400" y2="100" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="150" x2="400" y2="150" stroke="#f1f5f9" strokeWidth="1" />
                          
                          {/* SVG line */}
                          <path
                            d="M 20 160 L 120 130 L 220 90 L 320 60 L 380 40"
                            fill="none"
                            stroke="#E85A2A"
                            strokeWidth="4"
                            strokeLinecap="round"
                          />
                          
                          {/* SVG dots */}
                          <circle cx="20" cy="160" r="5" fill="#E85A2A" />
                          <circle cx="120" cy="130" r="5" fill="#E85A2A" />
                          <circle cx="220" cy="90" r="5" fill="#E85A2A" />
                          <circle cx="320" cy="60" r="5" fill="#E85A2A" />
                          <circle cx="380" cy="40" r="6" fill="#0A3D62" />
                        </svg>

                        <div className="flex justify-between text-[10px] text-[#3D5568] mt-3 font-mono">
                          <span>Jun 15 (150g)</span>
                          <span>Jun 22 (180g)</span>
                          <span>Jun 29 (205g)</span>
                          <span>Jul 03 ({farmState.lastBiomassWeight})</span>
                        </div>
                      </div>
                    </div>

                    {/* FCR Chart */}
                    <div className="bg-white p-6 rounded-[32px] border border-gray-200 shadow-sm">
                      <h3 className="font-extrabold text-base uppercase text-[#0A3D62] mb-1">
                        Historical FCR Value Curve
                      </h3>
                      <p className="text-xs text-[#3D5568] mb-6">Lower values indicate increased digestive efficiency.</p>

                      {/* SVG Line chart */}
                      <div className="h-56 w-full relative">
                        <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                          {/* Grid Lines */}
                          <line x1="0" y1="50" x2="400" y2="50" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="100" x2="400" y2="100" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="150" x2="400" y2="150" stroke="#f1f5f9" strokeWidth="1" />
                          
                          {/* SVG line */}
                          <path
                            d="M 20 50 L 120 75 L 220 110 L 320 135 L 380 150"
                            fill="none"
                            stroke="#1E7B34"
                            strokeWidth="4"
                            strokeLinecap="round"
                          />
                          
                          {/* SVG dots */}
                          <circle cx="20" cy="50" r="5" fill="#1E7B34" />
                          <circle cx="120" cy="75" r="5" fill="#1E7B34" />
                          <circle cx="220" cy="110" r="5" fill="#1E7B34" />
                          <circle cx="320" cy="135" r="5" fill="#1E7B34" />
                          <circle cx="380" cy="150" r="6" fill="#0A3D62" />
                        </svg>

                        <div className="flex justify-between text-[10px] text-[#3D5568] mt-3 font-mono">
                          <span>Jun 15 (1.22)</span>
                          <span>Jun 22 (1.18)</span>
                          <span>Jun 29 (1.16)</span>
                          <span>Jul 03 ({farmState.currentFcr})</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* 8. SETTINGS SCREEN */}
              {currentScreen === "settings" && (
                <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-md border border-[#0A3D62]/5 space-y-8">
                    
                    <div>
                      <h2 className="text-2xl md:text-3xl font-black text-[#0A3D62] mb-1 uppercase">
                        App & Hardware Settings
                      </h2>
                      <p className="text-sm text-[#3D5568]">
                        Calibrate the algorithms and view system pairing details for Western Visayas node operations.
                      </p>
                    </div>

                    {/* Algorithmic Calibrations */}
                    <div className="space-y-4 border-t border-gray-150 pt-6">
                      <h3 className="font-extrabold text-base uppercase text-[#0A3D62] flex items-center gap-1.5">
                        <Sliders className="w-5 h-5 text-[#E85A2A]" /> Algorithmic Calibrations
                      </h3>
                      
                      <div className="grid md:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                            Feeding Rate (% Biomass Weight / Day)
                          </label>
                          <select
                            value={farmState.feedingRatePercent}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setFarmState(prev => ({ ...prev, feedingRatePercent: val }));
                              triggerToast(`Feeding rate calibrated to ${val}% of pond biomass/day.`, "success");
                            }}
                            className="w-full px-4 py-3 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl font-bold"
                          >
                            <option value={2}>2.0% BW/Day (Restricted ration)</option>
                            <option value={3}>3.0% BW/Day (Optimal commercial growth)</option>
                            <option value={4}>4.0% BW/Day (Rapid feed program)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                            Feeding Runs Per Day
                          </label>
                          <select
                            value={farmState.feedsPerDay}
                            disabled
                            className="w-full px-4 py-3 bg-[#F4F7F6] text-[#3D5568] border border-gray-200 rounded-xl font-bold cursor-not-allowed"
                          >
                            <option value={4}>4 times per day (Standard Scheduled)</option>
                          </select>
                          <span className="text-[10px] text-[#3D5568] font-mono leading-tight block">
                            Locked to safety window (06:00 to 19:00).
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hardware node specs */}
                    <div className="space-y-4 border-t border-gray-150 pt-6">
                      <h3 className="font-extrabold text-base uppercase text-[#0A3D62] flex items-center gap-1.5">
                        <Sliders className="w-5 h-5 text-[#0A3D62]" /> Node Pairing Specification
                      </h3>

                      <div className="p-4 bg-[#F4F7F6] rounded-2xl border border-gray-200 grid sm:grid-cols-2 gap-4 text-xs font-mono">
                        <div>
                          <p className="text-[#3D5568]">FIRMWARE STATE:</p>
                          <p className="font-extrabold text-[#0A3D62] text-sm">v1.4.2 Handshake OK</p>
                        </div>
                        <div>
                          <p className="text-[#3D5568]">ESP32 SIGNAL STRENGTH:</p>
                          <p className="font-extrabold text-[#1E7B34] text-sm">-58dB (Excellent Wifi)</p>
                        </div>
                        <div>
                          <p className="text-[#3D5568]">HARDWARE CHIP ID:</p>
                          <p className="font-extrabold text-[#0A3D62]">ESP32-D0WDQ6-AH-3221</p>
                        </div>
                        <div>
                          <p className="text-[#3D5568]">VOLTAGE RATING:</p>
                          <p className="font-extrabold text-[#0A3D62]">3.3V stable DC output</p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={handleResyncDevice}
                          className="bg-[#0A3D62] hover:bg-[#12588c] text-white px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2"
                        >
                          <RotateCw className="w-4 h-4" /> Reset ESP32 Handshake
                        </button>
                      </div>
                    </div>

                    {/* Language & Localizations */}
                    <div className="space-y-4 border-t border-gray-150 pt-6">
                      <h3 className="font-extrabold text-base uppercase text-[#0A3D62]">
                        Language & Translation Localization
                      </h3>
                      <div className="flex gap-4">
                        <button
                          onClick={() => setFarmState(p => ({ ...p, language: "en" }))}
                          className={`flex-1 p-4 rounded-2xl border text-center font-bold text-sm transition-all ${
                            farmState.language === "en"
                              ? "bg-[#0A3D62] text-white border-[#0A3D62] shadow-md"
                              : "bg-white text-[#0A3D62] hover:bg-gray-50"
                          }`}
                        >
                          English (Global Aquaculture Standard)
                        </button>
                        <button
                          onClick={() => setFarmState(p => ({ ...p, language: "hil" }))}
                          className={`flex-1 p-4 rounded-2xl border text-center font-bold text-sm transition-all ${
                            farmState.language === "hil"
                              ? "bg-[#0A3D62] text-white border-[#0A3D62] shadow-md"
                              : "bg-white text-[#0A3D62] hover:bg-gray-50"
                          }`}
                        >
                          Hiligaynon (Western Visayas Native)
                        </button>
                      </div>
                    </div>

                    {/* Danger log out */}
                    <div className="border-t border-gray-150 pt-6">
                      <button
                        onClick={handleLogout}
                        className="bg-[#C42B3A] hover:bg-[#a1202c] text-white font-extrabold text-xs px-5 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                        id="btn-settings-logout"
                      >
                        <LogOut className="w-4 h-4" /> Disconnect app & {t.logout}
                      </button>
                    </div>

                  </div>
                </div>
              )}

            </main>
          </div>

          {/* Bottom navigation bar for touch zone on MOBILE BREAKPOINT ONLY */}
          <nav className="lg:hidden h-16 bg-white border-t border-gray-200 flex justify-around items-center shrink-0 fixed bottom-0 left-0 right-0 z-40 px-2 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
            <button
              onClick={() => setCurrentScreen("dashboard")}
              className={`flex flex-col items-center justify-center flex-1 h-full font-bold ${
                currentScreen === "dashboard" ? "text-[#E85A2A]" : "text-[#3D5568]"
              }`}
              id="nav-bottom-dashboard"
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] mt-1">Dashboard</span>
            </button>

            <button
              onClick={() => setCurrentScreen("schedule")}
              className={`flex flex-col items-center justify-center flex-1 h-full font-bold ${
                currentScreen === "schedule" ? "text-[#E85A2A]" : "text-[#3D5568]"
              }`}
              id="nav-bottom-schedule"
            >
              <Clock className="w-5 h-5" />
              <span className="text-[10px] mt-1">Schedule</span>
            </button>

            <button
              onClick={() => setCurrentScreen("biomass")}
              className={`flex flex-col items-center justify-center flex-1 h-full font-bold ${
                currentScreen === "biomass" ? "text-[#E85A2A]" : "text-[#3D5568]"
              }`}
              id="nav-bottom-biomass"
            >
              <PlusCircle className="w-5 h-5" />
              <span className="text-[10px] mt-1">Log Sample</span>
            </button>

            <button
              onClick={() => setCurrentScreen("history")}
              className={`flex flex-col items-center justify-center flex-1 h-full font-bold ${
                currentScreen === "history" ? "text-[#E85A2A]" : "text-[#3D5568]"
              }`}
              id="nav-bottom-history"
            >
              <History className="w-5 h-5" />
              <span className="text-[10px] mt-1">History</span>
            </button>

            <button
              onClick={() => setCurrentScreen("settings")}
              className={`flex flex-col items-center justify-center flex-1 h-full font-bold ${
                currentScreen === "settings" ? "text-[#E85A2A]" : "text-[#3D5568]"
              }`}
              id="nav-bottom-settings"
            >
              <Settings className="w-5 h-5" />
              <span className="text-[10px] mt-1">Settings</span>
            </button>
          </nav>

        </div>
      )}

      {/* 9. CHAT BUBBLE & CHAT PANEL OVERLAY (Reachable on every authenticated screen) */}
      {isAuthenticated && currentScreen !== "landing" && currentScreen !== "login" && (
        <div className="fixed bottom-20 lg:bottom-8 right-4 lg:right-8 z-50 flex flex-col items-end gap-4">
          
          {/* Chat panel popup */}
          {isChatOpen && (
            <div className="w-[340px] md:w-[380px] h-[480px] bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col animate-scale-up text-[#0A3D62]">
              
              {/* Panel Header */}
              <div className="bg-[#0A3D62] text-white p-4 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[#E85A2A]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm leading-tight">OptiFeed AI Assistant</h4>
                    <span className="text-[10px] text-[#F4F7F6]/60 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1E7B34] animate-pulse"></span> Grounded in Live Farm State
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="text-white/80 hover:text-white p-1 hover:bg-white/10 rounded-lg transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Chat Content log */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#F4F7F6]">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        msg.sender === "user"
                          ? "bg-[#E85A2A] text-white rounded-tr-none"
                          : "bg-white text-[#0A3D62] rounded-tl-none border border-gray-150"
                      }`}
                    >
                      {/* Process bold markdowns for cleaner assistant outputs */}
                      <p className="whitespace-pre-line">
                        {msg.text}
                      </p>
                    </div>
                    <span className="text-[9px] text-[#3D5568] mt-1 font-mono">{msg.timestamp}</span>
                  </div>
                ))}

                {isChatTyping && (
                  <div className="flex flex-col items-start">
                    <div className="bg-white p-3.5 rounded-2xl rounded-tl-none border border-gray-150 shadow-sm flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#0A3D62] animate-bounce" style={{ animationDelay: "0ms" }}></span>
                      <span className="w-2 h-2 rounded-full bg-[#0A3D62] animate-bounce" style={{ animationDelay: "150ms" }}></span>
                      <span className="w-2 h-2 rounded-full bg-[#0A3D62] animate-bounce" style={{ animationDelay: "300ms" }}></span>
                    </div>
                  </div>
                )}
                
                <div ref={chatEndRef} />
              </div>

              {/* Quick Reply Chips wrapper */}
              <div className="p-2 border-t border-gray-150 bg-white flex gap-1.5 overflow-x-auto shrink-0 scrollbar-none">
                {[
                  "When's my next feeding?",
                  "How do I log a sample?",
                  "What's my current FCR?",
                  "Why was a feeding missed?"
                ].map((chip) => (
                  <button
                    key={chip}
                    onClick={() => handleChatQuickReply(chip)}
                    className="shrink-0 bg-[#F4F7F6] hover:bg-[#0A3D62] hover:text-white text-[11px] text-[#0A3D62] font-semibold py-1.5 px-3 rounded-full border border-gray-200 transition-all font-sans"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input Form */}
              <form onSubmit={handleSendChatMessage} className="p-3 border-t border-gray-150 bg-white flex gap-2 shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask OptiFeed Assistant..."
                  className="flex-1 px-4 py-2.5 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#E85A2A] transition-all"
                />
                <button
                  type="submit"
                  className="bg-[#0A3D62] hover:bg-[#12588c] text-white p-2.5 rounded-xl transition-all shadow-md shrink-0 flex items-center justify-center"
                >
                  <CornerDownLeft className="w-4 h-4" />
                </button>
              </form>

            </div>
          )}

          {/* Core Bubble button */}
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className="w-14 h-14 bg-[#E85A2A] hover:bg-[#d04a1f] rounded-full shadow-2xl flex items-center justify-center text-white border-4 border-white transition-all transform hover:-translate-y-1 active:scale-90"
            title="Talk to OptiFeed Assistant"
            id="chat-bubble-toggle"
          >
            {isChatOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
          </button>

        </div>
      )}

      {/* CONFIRM MANUAL FEED OVERRIDE MODAL */}
      {showConfirmFeedNow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in text-[#0A3D62]">
          <div className="bg-white rounded-[32px] p-6 md:p-8 max-w-md w-full border border-gray-200 shadow-2xl space-y-6">
            <div>
              <h3 className="font-sans font-black text-xl md:text-2xl uppercase tracking-tight text-[#C42B3A] mb-2">
                Trigger Manual Feeding?
              </h3>
              <p className="text-sm text-[#3D5568] leading-relaxed">
                This will send an immediate **auger motor manual override request** of <strong className="text-[#0A3D62] font-black">{farmState.nextFeedingVolume}</strong> directly to the physical ESP32 automatic feeder controller.
              </p>
            </div>

            <div className="bg-[#F4F7F6] p-4 rounded-2xl border border-gray-150 text-xs text-[#3D5568] space-y-1">
              <p>📍 Feeder Node: <strong className="font-mono text-[#0A3D62]">ILO-POND-01</strong></p>
              <p>📍 Connection Link: <strong className="text-[#1E7B34] font-bold">Connected • RSSI -58dB</strong></p>
              <p>📍 Feed Portion: <strong className="text-[#E85A2A] font-extrabold">{farmState.nextFeedingVolume} of 4mm pellets</strong></p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmFeedNow(false)}
                className="flex-1 bg-[#F4F7F6] text-[#3D5568] font-bold text-sm py-3.5 rounded-xl hover:bg-gray-100 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleFeedNow}
                className="flex-1 bg-[#E85A2A] text-white font-extrabold text-sm py-3.5 rounded-xl hover:bg-[#d04a1f] shadow-lg transition-all"
                id="btn-confirm-feed-now-submit"
              >
                Yes, Dispense Now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
