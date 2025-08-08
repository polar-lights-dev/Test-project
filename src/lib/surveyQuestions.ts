import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface SurveyQuestion {
  id: string;
  type: 'radio' | 'checkbox' | 'text';
  label: string;
  options?: string[];
}

export interface SurveyQuestions {
  questions: SurveyQuestion[];
}

export const getDefaultQuestions = (): SurveyQuestions => {
  return defaultQuestions as SurveyQuestions;
};

export const getStoreQuestions = async (storeId: string): Promise<SurveyQuestions> => {
  try {
    const storeQuestionsRef = doc(db, 'store-surveys', storeId);
    const storeQuestionsDoc = await getDoc(storeQuestionsRef);

    if (storeQuestionsDoc.exists()) {
      return storeQuestionsDoc.data() as SurveyQuestions;
    } else {
      // If store doesn't have questions yet, return an empty set
      return { questions: [] };
    }
  } catch (error) {
    console.error('Error getting store questions:', error);
    throw error;
  }
};

export const updateStoreQuestions = async (storeId: string, questions: SurveyQuestions): Promise<void> => {
  try {
    const storeQuestionsRef = doc(db, 'store-surveys', storeId);
    await setDoc(storeQuestionsRef, questions, { merge: true });
  } catch (error) {
    console.error('Error updating store questions:', error);
    throw error;
  }
}; 
import defaultQuestions from '../data/default-survey-questions.json';
 