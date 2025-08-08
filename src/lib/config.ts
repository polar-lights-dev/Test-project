// Configuration for the application
export const config = {
  // OpenAI Configuration
  openai: {
    apiKey: import.meta.env.VITE_OPENAI_API_KEY,
    model: 'gpt-4o',
    temperature: 0.7,
    maxTokens: {
      review: 500,
      reply: 400
    }
  },
  
  // Firebase Configuration
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCEZTP6hxmIKETSmy8NE7x9-pBn76TtCY0",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "review-generator-f5a51.firebaseapp.com",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "review-generator-f5a51",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "review-generator-f5a51.firebasestorage.app",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "112298439653",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:112298439653:web:35c4f9c0e4e13f6d05350c",
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-LCF2HYVS5M"
  },
  
  // Application Configuration
  app: {
    name: 'クチコミ無双 システム',
    version: '1.0.0',
    environment: import.meta.env.MODE || 'development'
  }
};

// Helper function to check if OpenAI is configured
export const isOpenAIConfigured = (): boolean => {
  try {
    return !!config.openai.apiKey && config.openai.apiKey.trim() !== '';
  } catch (error) {
    console.warn('Error checking OpenAI configuration:', error);
    return false;
  }
};

// Helper function to get OpenAI configuration
export const getOpenAIConfig = () => {
  if (!isOpenAIConfigured()) {
    throw new Error('OpenAI API key is not configured. Please set VITE_OPENAI_API_KEY environment variable.');
  }
  
  return config.openai;
};
