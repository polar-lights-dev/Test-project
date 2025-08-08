import { db } from './firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  runTransaction,
  DocumentData,
  QuerySnapshot,
  DocumentSnapshot,
  Query,
  CollectionReference
} from 'firebase/firestore';

// Utility function to remove undefined values from objects
export const cleanObjectForFirestore = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(cleanObjectForFirestore).filter(item => item !== undefined);
  }
  
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = cleanObjectForFirestore(value);
      }
    }
    return cleaned;
  }
  
  return obj;
};

// Generic CRUD operations
export class FirestoreService {
  // Create a new document
  static async create<T extends DocumentData>(
    collectionName: string,
    data: T
  ): Promise<string> {
    try {
      // Clean the data to remove undefined values
      const cleanedData = cleanObjectForFirestore({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      const docRef = await addDoc(collection(db, collectionName), cleanedData);
      return docRef.id;
    } catch (error) {
      console.error(`Error creating document in ${collectionName}:`, error);
      throw error;
    }
  }

  // Get a single document by ID
  static async getById<T>(
    collectionName: string,
    documentId: string
  ): Promise<T | null> {
    try {
      const docRef = doc(db, collectionName, documentId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
      }
      return null;
    } catch (error) {
      console.error(`Error getting document from ${collectionName}:`, error);
      throw error;
    }
  }

  // Get all documents from a collection
  static async getAll<T>(
    collectionName: string,
    orderByField?: string,
    orderDirection: 'asc' | 'desc' = 'desc'
  ): Promise<T[]> {
    try {
      let q = collection(db, collectionName);
      
      if (orderByField) {
        q = query(q, orderBy(orderByField, orderDirection));
      }
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as T[];
    } catch (error) {
      console.error(`Error getting all documents from ${collectionName}:`, error);
      throw error;
    }
  }

  // Update a document
  static async update<T extends DocumentData>(
    collectionName: string,
    documentId: string,
    data: Partial<T>
  ): Promise<void> {
    try {
      // Clean the data to remove undefined values
      const cleanedData = cleanObjectForFirestore({
        ...data,
        updatedAt: serverTimestamp()
      });
      
      const docRef = doc(db, collectionName, documentId);
      await updateDoc(docRef, cleanedData);
    } catch (error) {
      console.error(`Error updating document in ${collectionName}:`, error);
      throw error;
    }
  }

  // Delete a document
  static async delete(
    collectionName: string,
    documentId: string
  ): Promise<void> {
    try {
      const docRef = doc(db, collectionName, documentId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error(`Error deleting document from ${collectionName}:`, error);
      throw error;
    }
  }

  // Query documents with filters
  static async query<T>(
    collectionName: string,
    filters: Array<{ field: string; operator: any; value: any }>,
    orderByField?: string,
    orderDirection: 'asc' | 'desc' = 'desc',
    limitCount?: number
  ): Promise<T[]> {
    try {
      let q: Query<DocumentData> | CollectionReference<DocumentData> = collection(db, collectionName);
      
      // Apply filters
      filters.forEach(filter => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });
      
      // Apply ordering
      if (orderByField) {
        q = query(q, orderBy(orderByField, orderDirection));
      }
      
      // Apply limit
      if (limitCount) {
        q = query(q, limit(limitCount));
      }
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as object)
      })) as T[];
    } catch (error) {
      console.error(`Error querying documents from ${collectionName}:`, error);
      throw error;
    }
  }

  // Real-time listener for a single document
  static subscribeToDocument<T>(
    collectionName: string,
    documentId: string,
    callback: (data: T | null) => void
  ): () => void {
    const docRef = doc(db, collectionName, documentId);
    
    const unsubscribe = onSnapshot(docRef, (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() } as T);
      } else {
        callback(null);
      }
    });
    
    return unsubscribe;
  }

  // Real-time listener for a collection
  static subscribeToCollection<T>(
    collectionName: string,
    callback: (data: T[]) => void,
    filters?: Array<{ field: string; operator: any; value: any }>,
    orderByField?: string,
    orderDirection: 'asc' | 'desc' = 'desc'
  ): () => void {
    let q: any = collection(db, collectionName);
    
    if (filters) {
      filters.forEach(filter => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });
    }
    
    if (orderByField) {
      q = query(q, orderBy(orderByField, orderDirection));
    }
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as T[];
      callback(data);
    });
    
    return unsubscribe;
  }

  // Batch operations
  static async batchWrite(operations: Array<{
    type: 'create' | 'update' | 'delete';
    collection: string;
    id?: string;
    data?: any;
  }>): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      operations.forEach(operation => {
        if (operation.type === 'create') {
          const docRef = doc(collection(db, operation.collection));
          const cleanedData = cleanObjectForFirestore({
            ...operation.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          batch.set(docRef, cleanedData);
        } else if (operation.type === 'update' && operation.id) {
          const docRef = doc(db, operation.collection, operation.id);
          const cleanedData = cleanObjectForFirestore({
            ...operation.data,
            updatedAt: serverTimestamp()
          });
          batch.update(docRef, cleanedData);
        } else if (operation.type === 'delete' && operation.id) {
          const docRef = doc(db, operation.collection, operation.id);
          batch.delete(docRef);
        }
      });
      
      await batch.commit();
    } catch (error) {
      console.error('Error in batch write:', error);
      throw error;
    }
  }

  // Transaction operations
  static async runTransaction<T>(
    updateFunction: (transaction: any) => Promise<T>
  ): Promise<T> {
    try {
      return await runTransaction(db, updateFunction);
    } catch (error) {
      console.error('Error in transaction:', error);
      throw error;
    }
  }
}

// Specific services for your app
export class StoreService {
  static async getStoreByEmail(email: string) {
    const stores = await FirestoreService.query('stores', [
      { field: 'email', operator: '==', value: email }
    ]);
    return stores[0] || null;
  }

  static async getStoreById(storeId: string) {
    return await FirestoreService.getById('stores', storeId);
  }

  static async updateStoreSettings(storeId: string, settings: any) {
    return await FirestoreService.update('stores', storeId, settings);
  }

  static subscribeToStore(storeId: string, callback: (store: any) => void) {
    return FirestoreService.subscribeToDocument('stores', storeId, callback);
  }
}

export class SurveyService {
  static async getSurveysByStore(storeId: string) {
    return await FirestoreService.query('surveys', [
      { field: 'storeId', operator: '==', value: storeId }
    ], 'createdAt', 'desc');
  }

  static async createSurvey(surveyData: any) {
    return await FirestoreService.create('surveys', surveyData);
  }

  static subscribeToStoreSurveys(storeId: string, callback: (surveys: any[]) => void) {
    return FirestoreService.subscribeToCollection('surveys', callback, [
      { field: 'storeId', operator: '==', value: storeId }
    ], 'createdAt', 'desc');
  }
}

export class ReviewService {
  static async getReviewsByStore(storeId: string) {
    return await FirestoreService.query('reviews', [
      { field: 'storeId', operator: '==', value: storeId }
    ], 'createdAt', 'desc');
  }

  static async updateReviewStatus(reviewId: string, status: string) {
    return await FirestoreService.update('reviews', reviewId, { status });
  }

  static subscribeToStoreReviews(storeId: string, callback: (reviews: any[]) => void) {
    return FirestoreService.subscribeToCollection('reviews', callback, [
      { field: 'storeId', operator: '==', value: storeId }
    ], 'createdAt', 'desc');
  }
}

export class UserService {
  static async getUserById(userId: string) {
    return await FirestoreService.getById('users', userId);
  }

  static async updateUserRole(userId: string, role: string) {
    return await FirestoreService.update('users', userId, { role });
  }

  static async getUsersByRole(role: string) {
    return await FirestoreService.query('users', [
      { field: 'role', operator: '==', value: role }
    ], 'createdAt', 'desc');
  }
}
