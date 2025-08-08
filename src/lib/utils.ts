import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export interface GlobalSettings {
  maintenanceMode: boolean;
  newRegistrationEnabled: boolean;
  defaultPaymentGracePeriod: number;
  systemMessage: string;
  supportEmail: string;
}

// Default settings
export const defaultGlobalSettings: GlobalSettings = {
  maintenanceMode: false,
  newRegistrationEnabled: true,
  defaultPaymentGracePeriod: 7,
  systemMessage: "",
  supportEmail: "support@example.com",
};

// Firebase-based global settings functions
import { db } from "./firebase";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";

const GLOBAL_SETTINGS_DOC_ID = "globalSettings";

export const getGlobalSettings = async (): Promise<GlobalSettings> => {
  try {
    const docRef = doc(db, "system", GLOBAL_SETTINGS_DOC_ID);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { ...defaultGlobalSettings, ...docSnap.data() };
    } else {
      // If document doesn't exist, create it with default settings
      await setGlobalSettings(defaultGlobalSettings);
      return defaultGlobalSettings;
    }
  } catch (error) {
    console.error("Error getting global settings:", error);
    return defaultGlobalSettings;
  }
};

export const setGlobalSettings = async (settings: GlobalSettings): Promise<void> => {
  try {
    const docRef = doc(db, "system", GLOBAL_SETTINGS_DOC_ID);
    await setDoc(docRef, settings);
  } catch (error) {
    console.error("Error setting global settings:", error);
    throw error;
  }
};

export const subscribeToGlobalSettings = (
  callback: (settings: GlobalSettings) => void
): (() => void) => {
  const docRef = doc(db, "system", GLOBAL_SETTINGS_DOC_ID);
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
      const settings = { ...defaultGlobalSettings, ...doc.data() };
      callback(settings);
    } else {
      callback(defaultGlobalSettings);
    }
  }, (error) => {
    console.error("Error subscribing to global settings:", error);
    callback(defaultGlobalSettings);
  });
};

// Store-specific prompts functions
export interface StorePrompts {
  reviewPrompt?: string;
  replyPrompt?: string;
}

export const getStorePrompts = async (storeId: string): Promise<StorePrompts> => {
  try {
    const storePromptsRef = doc(db, "store-prompts", storeId);
    const storePromptsDoc = await getDoc(storePromptsRef);
    
    if (storePromptsDoc.exists()) {
      return storePromptsDoc.data() as StorePrompts;
    } else {
      // Return empty prompts if none exist
      return {};
    }
  } catch (error) {
    console.error("Error getting store prompts:", error);
    return {};
  }
};

export const setStorePrompts = async (storeId: string, prompts: StorePrompts): Promise<void> => {
  try {
    const storePromptsRef = doc(db, "store-prompts", storeId);
    await setDoc(storePromptsRef, prompts);
  } catch (error) {
    console.error("Error setting store prompts:", error);
    throw error;
  }
};
