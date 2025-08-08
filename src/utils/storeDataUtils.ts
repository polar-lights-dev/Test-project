
// Utility functions for managing store-specific data

export const getStoreKey = (baseKey: string, storeId: string): string => {
  return `${baseKey}_${storeId}`;
};

export const getStoreData = (key: string, storeId: string) => {
  const storeKey = getStoreKey(key, storeId);
  const data = localStorage.getItem(storeKey);
  return data ? JSON.parse(data) : [];
};

export const setStoreData = (key: string, storeId: string, data: any) => {
  const storeKey = getStoreKey(key, storeId);
  localStorage.setItem(storeKey, JSON.stringify(data));
};

export const getCurrentStoreId = (): string | null => {
  return localStorage.getItem("currentStoreId");
};

export const isStoreDataKey = (key: string): boolean => {
  return key.includes("managementReviews") || key.includes("surveyAnswers");
};
