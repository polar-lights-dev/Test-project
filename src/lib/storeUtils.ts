import { db } from './firebase';
import { collection, doc, getDoc, query, where, getDocs } from 'firebase/firestore';

export interface StoreData {
  id: string;
  email: string;
  name: string;
  address: string;
  phone: string;
  businessHours: string;
  paymentStatus: 'paid' | 'unconfirmed';
  accountStatus: 'active' | 'inactive';
  createdAt: string;
  lastLogin: string;
  surveyQuestions: string[];
  googleMapsUrl?: string;
}

/**
 * Get store by document ID
 */
export const getStoreById = async (storeId: string): Promise<StoreData | null> => {
  try {
    if (!storeId || typeof storeId !== 'string' || storeId.trim() === '') {
      console.warn('Invalid storeId provided:', storeId);
      return null;
    }

    const docRef = doc(db, 'stores', storeId.trim());
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...docSnap.data()
      } as StoreData;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting store by ID:', error);
    throw new Error('店舗情報の取得に失敗しました');
  }
};

/**
 * Get store by email
 */
export const getStoreByEmail = async (email: string): Promise<StoreData | null> => {
  try {
    if (!email || typeof email !== 'string' || email.trim() === '') {
      console.warn('Invalid email provided:', email);
      return null;
    }

    const storesRef = collection(db, 'stores');
    const q = query(storesRef, where('email', '==', email.trim()));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data()
      } as StoreData;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting store by email:', error);
    throw new Error('店舗情報の取得に失敗しました');
  }
};

/**
 * Get store by store ID (from the id field)
 */
export const getStoreByStoreId = async (storeId: string): Promise<StoreData | null> => {
  try {
    if (!storeId || typeof storeId !== 'string' || storeId.trim() === '') {
      console.warn('Invalid storeId provided:', storeId);
      return null;
    }

    const trimmedStoreId = storeId.trim();
    console.log('Looking for store with ID:', trimmedStoreId);

    const storesRef = collection(db, 'stores');
    const q = query(storesRef, where('id', '==', trimmedStoreId));
    const querySnapshot = await getDocs(q);
    
    console.log('Query result count:', querySnapshot.size);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      const storeData = {
        id: doc.id,
        ...doc.data()
      } as StoreData;
      console.log('Found store:', storeData.name);
      return storeData;
    }
    
    console.log('No store found with ID:', trimmedStoreId);
    return null;
  } catch (error) {
    console.error('Error getting store by store ID:', error);
    throw new Error('店舗情報の取得に失敗しました');
  }
};

/**
 * Validate store ID format
 */
export const validateStoreId = (storeId: string): boolean => {
  if (!storeId || typeof storeId !== 'string') {
    return false;
  }
  
  const trimmedId = storeId.trim();
  
  // Check if it's a valid Firestore document ID
  // Firestore document IDs must be non-empty strings and cannot contain:
  // - forward slashes (/)
  // - periods (.)
  // - double periods (..)
  // - backslashes (\)
  // - control characters
  if (trimmedId === '' || 
      trimmedId.includes('/') || 
      trimmedId.includes('.') || 
      trimmedId.includes('\\') ||
      /[\x00-\x1F\x7F]/.test(trimmedId)) {
    return false;
  }
  
  return true;
};

/**
 * Generate a readable store ID from store name
 */
export const generateReadableStoreId = (storeName: string): string => {
  if (!storeName || typeof storeName !== 'string') {
    return '';
  }
  
  // Convert to lowercase and replace spaces/special chars with hyphens
  const baseId = storeName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .trim();
  
  // Add timestamp to ensure uniqueness
  const timestamp = Date.now().toString().slice(-6); // Last 6 digits
  return `${baseId}-${timestamp}`;
};
