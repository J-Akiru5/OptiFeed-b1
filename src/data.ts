import { BiomassLog, FeedingHistoryItem, ChatMessage, FarmState } from "./types";

export const INITIAL_BIOMASS_LOGS: BiomassLog[] = [
  { id: "1", weight: 150, length: 18, count: 15, date: "2026-06-15", computedFcr: 1.22 },
  { id: "2", weight: 180, length: 21, count: 18, date: "2026-06-22", computedFcr: 1.18 },
  { id: "3", weight: 205, length: 23, count: 20, date: "2026-06-29", computedFcr: 1.16 },
  { id: "4", weight: 220, length: 24, count: 22, date: "2026-07-03", computedFcr: 1.15 },
];

export const INITIAL_FEEDING_HISTORY: FeedingHistoryItem[] = [
  { id: "h10", time: "06:00", date: "Jul 04", volume: 330, status: "On Time", deviceOnline: true },
  { id: "h9", time: "19:00", date: "Jul 03", volume: 330, status: "On Time", deviceOnline: true },
  { id: "h8", time: "18:15", date: "Jul 03", volume: 50, status: "Manual", deviceOnline: true, notes: "Manual override burst" },
  { id: "h7", time: "14:00", date: "Jul 03", volume: 330, status: "On Time", deviceOnline: true },
  { id: "h6", time: "10:00", date: "Jul 03", volume: 330, status: "On Time", deviceOnline: true },
  { id: "h5", time: "06:00", date: "Jul 03", volume: 330, status: "On Time", deviceOnline: true },
  { id: "h4", time: "19:00", date: "Jul 02", volume: 310, status: "On Time", deviceOnline: true },
  { id: "h3", time: "14:00", date: "Jul 02", volume: 310, status: "Missed", deviceOnline: false, notes: "ESP32 disconnected from network" },
  { id: "h2", time: "10:00", date: "Jul 02", volume: 310, status: "On Time", deviceOnline: true },
  { id: "h1", time: "06:00", date: "Jul 02", volume: 310, status: "On Time", deviceOnline: true },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    sender: "assistant",
    text: "Mabuhay! I am your OptiFeed Virtual Assistant. I am grounded in your live farm state.\n\nAsk me anything about your scheduled feeds, latest biomass weight, FCR values, or device history!",
    timestamp: "08:00 AM",
  },
];

export const INITIAL_FARM_STATE: FarmState = {
  isConnected: true,
  connectionStatus: "online",
  lastSyncedTime: "4 minutes ago",
  nextFeedingTime: "10:00",
  nextFeedingVolume: "330g",
  lastBiomassWeight: "220g",
  currentFcr: "1.15",
  daysUntilSample: 6,
  feedingRatePercent: 3, // % body weight/day
  feedsPerDay: 4,        // feedings/day (06:00, 10:00, 14:00, 19:00)
  isFeedingPaused: false,
  language: "en",
};

// Standard constants
export const POND_POPULATION_STABLE = 200; // 200 fish in the pond

/**
 * Calculates feed volume per feeding based on:
 * - averageWeight (grams)
 * - feedingRatePercent (% body weight per day)
 * - feedsPerDay (feedings per day)
 * - pondPopulation (number of fish)
 */
export function calculateFeedVolumePerFeeding(
  averageWeight: number,
  feedingRatePercent: number,
  feedsPerDay: number,
  pondPopulation: number = POND_POPULATION_STABLE
): number {
  const totalBiomassGrams = averageWeight * pondPopulation;
  const dailyFeedGrams = totalBiomassGrams * (feedingRatePercent / 100);
  const feedVolumePerFeeding = dailyFeedGrams / feedsPerDay;
  return Math.round(feedVolumePerFeeding);
}

// Translations dictionary for English and Hiligaynon
export const TRANSLATIONS = {
  en: {
    dashboard: "Dashboard",
    schedule: "Schedule",
    logSample: "Log Sample",
    history: "History",
    growth: "Growth & FCR",
    settings: "Settings",
    nextFeeding: "Next Scheduled Feeding",
    feedVolume: "Feed Volume",
    deviceStatus: "Device Link",
    connected: "Connected",
    disconnected: "Disconnected",
    reconnecting: "Reconnecting...",
    lastSynced: "Last synced",
    feedNow: "Feed Now",
    pauseSchedule: "Pause Schedule",
    resumeSchedule: "Resume Schedule",
    biomassLog: "Biomass Log",
    saveSample: "Save Sample",
    daysUntilSample: "days until next sample",
    growthTrend: "Growth Trend",
    fcrTrend: "Feed Conversion Ratio (FCR)",
    logout: "Log Out",
    welcomeBack: "Welcome Back",
    remoteFarmControl: "Remote Control & Peace of Mind",
    lastBiomass: "Last Biomass Weight",
    fcr: "Current FCR",
  },
  hil: {
    dashboard: "Dashboard",
    schedule: "Skedyul",
    logSample: "Log sang Sample",
    history: "Kasaysayan",
    growth: "Pagtubo kag FCR",
    settings: "Mga Seting",
    nextFeeding: "Masunod nga Skedyul sang Pagpakaon",
    feedVolume: "Kadamuon sang Pagkaon",
    deviceStatus: "Koneksyon",
    connected: "Konektado",
    disconnected: "Wala Koneksyon",
    reconnecting: "Nagakonekta liwat...",
    lastSynced: "Katapusan nga sync",
    feedNow: "Pakaunon Subong",
    pauseSchedule: "Untaton ang Skedyul",
    resumeSchedule: "Padayunon ang Skedyul",
    biomassLog: "Log sang Biomass",
    saveSample: "I-save ang Sample",
    daysUntilSample: "ka adlaw antes magsample liwat",
    growthTrend: "Pagtubo sang Isda",
    fcrTrend: "Feed Conversion Ratio (FCR)",
    logout: "Mag-gwa sa App",
    welcomeBack: "Maayong Pagbalik",
    remoteFarmControl: "Kontrol sa Malayo kag Kalinong sang Paminsaron",
    lastBiomass: "Katapusan nga Timbang",
    fcr: "Subong nga FCR",
  },
};
