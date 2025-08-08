
export interface SurveyQuestion {
  type: "radio" | "checkbox" | "text" | "star";
  label: string;
  options?: string[];
  maxSelections?: number;
}

// Base survey data that maps question keys to their answers
export interface SurveyData {
  [key: string]: string | string[];
}

// Extending SurveyData but excluding hasReview from the index signature
export interface SurveyEntry {
  id: string;
  timestamp: string;
  hasReview: boolean;
  paymentStatus?: "paid" | "unconfirmed";
  [key: string]: string | string[] | boolean; // Updated index signature to accept boolean for hasReview
}

export interface SurveyConfig {
  questions: SurveyQuestion[];
}

export interface StoreSetting {
  storeName: string;
  productName: string;
  additionalKeywords: string;
  reviewPrompt?: string;
  replyPrompt?: string;
}

export interface ReviewResult {
  reviewText: string;
  replyText?: string;
  rating?: string;
}
export interface ReviewEntry {
  id: string;
  timestamp: string;
  reviewText: string;
  replyText?: string;
  isReplied: boolean;
  flagged?: boolean;
}

export interface UserSettings {
  isAdmin: boolean;
  paymentStatus: "paid" | "unconfirmed";
}