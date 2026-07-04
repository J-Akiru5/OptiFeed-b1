export type ScreenType =
  | "landing"
  | "login"
  | "dashboard"
  | "schedule"
  | "biomass"
  | "history"
  | "growth"
  | "settings";

export type ConnectionStatus = "online" | "offline" | "reconnecting";

export interface BiomassLog {
  id: string;
  weight: number; // average weight in grams
  length: number; // average length in cm
  count: number;  // number of sample fish measured
  date: string;   // format "YYYY-MM-DD"
  computedFcr: number;
}

export interface FeedingHistoryItem {
  id: string;
  time: string;   // format e.g. "12:00"
  date: string;   // format e.g. "Jul 04"
  volume: number; // in grams
  status: "On Time" | "Missed" | "Manual";
  deviceOnline: boolean;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
}

export interface FarmState {
  isConnected: boolean;
  connectionStatus: ConnectionStatus;
  lastSyncedTime: string;
  nextFeedingTime: string;
  nextFeedingVolume: string; // e.g. "340g"
  lastBiomassWeight: string; // e.g. "220g"
  currentFcr: string;        // e.g. "1.15"
  daysUntilSample: number;
  feedingRatePercent: number; // % body weight/day, e.g. 3
  feedsPerDay: number;       // e.g. 4 feedings
  isFeedingPaused: boolean;
  language: "en" | "hil";    // English / Hiligaynon
}
