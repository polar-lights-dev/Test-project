import { db } from './firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';

export interface StorePrompt {
  id?: string;
  storeId: string;
  reviewPrompt: string;
  replyPrompt: string;
  // 文字数設定
  reviewMinLength?: number;
  reviewMaxLength?: number;
  replyMinLength?: number;
  replyMaxLength?: number;
  // キーワード設定
  reviewKeywords?: string[];
  replyKeywords?: string[];
  createdAt?: any;
  updatedAt?: any;
}

export interface StorePromptRequest {
  storeId: string;
  reviewPrompt?: string;
  replyPrompt?: string;
  reviewMinLength?: number;
  reviewMaxLength?: number;
  replyMinLength?: number;
  replyMaxLength?: number;
  reviewKeywords?: string[];
  replyKeywords?: string[];
}

/**
 * 店舗のプロンプト設定を取得
 */
export const getStorePrompts = async (storeId: string): Promise<StorePrompt | null> => {
  try {
    // Validate storeId
    if (!storeId || typeof storeId !== 'string' || storeId.trim() === '') {
      console.warn('Invalid storeId provided:', storeId);
      return null;
    }

    const docRef = doc(db, 'store-prompts', storeId.trim());
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...docSnap.data()
      } as StorePrompt;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting store prompts:', error);
    throw new Error('プロンプト設定の取得に失敗しました');
  }
};

/**
 * 店舗のプロンプト設定を作成または更新
 */
export const saveStorePrompts = async (storeId: string, prompts: Partial<StorePrompt>): Promise<void> => {
  try {
    // Validate storeId
    if (!storeId || typeof storeId !== 'string' || storeId.trim() === '') {
      throw new Error('有効な店舗IDが必要です');
    }

    const docRef = doc(db, 'store-prompts', storeId.trim());
    const docSnap = await getDoc(docRef);
    
    const promptData: Partial<StorePrompt> = {
      storeId: storeId.trim(),
      ...prompts,
      updatedAt: serverTimestamp()
    };
    
    if (docSnap.exists()) {
      // 既存のドキュメントを更新
      await updateDoc(docRef, promptData);
    } else {
      // 新しいドキュメントを作成
      await setDoc(docRef, {
        ...promptData,
        createdAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.error('Error saving store prompts:', error);
    throw new Error('プロンプト設定の保存に失敗しました');
  }
};

/**
 * 店舗のプロンプト設定を削除
 */
export const deleteStorePrompts = async (storeId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'store-prompts', storeId);
    await setDoc(docRef, { deleted: true, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error('Error deleting store prompts:', error);
    throw new Error('プロンプト設定の削除に失敗しました');
  }
};

/**
 * 複数の店舗のプロンプト設定を一括取得
 */
export const getMultipleStorePrompts = async (storeIds: string[]): Promise<StorePrompt[]> => {
  try {
    const prompts: StorePrompt[] = [];
    
    for (const storeId of storeIds) {
      const prompt = await getStorePrompts(storeId);
      if (prompt) {
        prompts.push(prompt);
      }
    }
    
    return prompts;
  } catch (error) {
    console.error('Error getting multiple store prompts:', error);
    throw new Error('複数店舗のプロンプト設定取得に失敗しました');
  }
};

/**
 * 全店舗のプロンプト設定を取得
 */
export const getAllStorePrompts = async (): Promise<StorePrompt[]> => {
  try {
    const promptsRef = collection(db, 'store-prompts');
    const querySnapshot = await getDocs(promptsRef);
    
    console.log('Total store-prompts documents found:', querySnapshot.size);
    
    const prompts: StorePrompt[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('Document data:', { id: doc.id, storeId: data?.storeId, deleted: data?.deleted });
      
      if (data && !data.deleted) {
        // storeIdが存在しない場合は、ドキュメントIDを使用
        const storeId = data.storeId || doc.id;
        const prompt = {
          id: doc.id,
          storeId: storeId,
          ...data
        } as StorePrompt;
        
        console.log('Adding prompt:', { id: prompt.id, storeId: prompt.storeId });
        prompts.push(prompt);
      }
    });
    
    console.log('Total valid prompts:', prompts.length);
    return prompts;
  } catch (error) {
    console.error('Error getting all store prompts:', error);
    throw new Error('全店舗のプロンプト設定取得に失敗しました');
  }
};

/**
 * デフォルトプロンプトを取得
 */
export const getDefaultPrompts = (): { 
  reviewPrompt: string; 
  replyPrompt: string;
  reviewMinLength: number;
  reviewMaxLength: number;
  replyMinLength: number;
  replyMaxLength: number;
  reviewKeywords: string[];
  replyKeywords: string[];
} => {
  return {
    reviewPrompt: `この内容をもとに、自然で魅力的な口コミ文を200〜300文字程度で作成してください。
以下の要素が文章に自然に含まれるように工夫してください：
- 注文メニューの名前
- 味の特徴（選択肢から）
- 店員の接客や雰囲気
- 地名・検索キーワード（必ず入れる）

フォームデータ：
{formData}

自然で魅力的な口コミ文を作成してください。`,
    
    replyPrompt: `店舗側として、感謝と共感を丁寧に伝える返信文を作成してください。
・敬語ベース
・感情のこもった自然な文調
・文末には「またのご来店を心よりお待ちしております。」を入れてください。
・ネガティブな内容にも冷静かつ前向きに対応できる返信を目指してください。

フォームデータ：
{formData}

店舗側の返信文を作成してください。`,
    
    // デフォルト文字数設定
    reviewMinLength: 200,
    reviewMaxLength: 300,
    replyMinLength: 100,
    replyMaxLength: 200,
    
    // デフォルトキーワード設定
    reviewKeywords: ['おいしい', '美味しい', '満足', 'おすすめ', 'また来たい'],
    replyKeywords: ['ありがとうございます', '感謝', 'お待ちしております', 'ご来店']
  };
};

/**
 * プロンプトテンプレートを取得
 */
export const getPromptTemplates = () => {
  return {
    casual: {
      reviewPrompt: `親しみやすい口調で、カジュアルな口コミ文を作成してください。
以下の要素を含めてください：
- 注文した料理
- 味の感想
- 店の雰囲気
- また来たい気持ち

フォームデータ：
{formData}

カジュアルで親しみやすい口コミ文を作成してください。`,
      
      replyPrompt: `親しみやすく、フレンドリーな返信文を作成してください。
・丁寧語ベースだが親しみやすい
・感謝の気持ちを込める
・「またお越しください！」で締める

フォームデータ：
{formData}

親しみやすい返信文を作成してください。`
    },
    
    formal: {
      reviewPrompt: `丁寧で上品な口コミ文を作成してください。
以下の要素を含めてください：
- 注文した料理
- 味の感想
- 店の雰囲気とサービス
- また来たい気持ち

フォームデータ：
{formData}

丁寧で上品な口コミ文を作成してください。`,
      
      replyPrompt: `丁寧で上品な返信文を作成してください。
・敬語ベース
・感謝の気持ちを丁寧に表現
・「またのご来店を心よりお待ちしております。」で締める

フォームデータ：
{formData}

丁寧で上品な返信文を作成してください。`
    },
    
    detailed: {
      reviewPrompt: `詳細で具体的な口コミ文を作成してください。
以下の要素を詳しく含めてください：
- 注文した料理の詳細
- 味の特徴と感想
- 店の雰囲気とサービス
- 価格対効果
- また来たい理由

フォームデータ：
{formData}

詳細で具体的な口コミ文を作成してください。`,
      
      replyPrompt: `詳細で丁寧な返信文を作成してください。
・敬語ベース
・具体的な感謝の表現
・改善点があれば前向きに対応
・「またのご来店を心よりお待ちしております。」で締める

フォームデータ：
{formData}

詳細で丁寧な返信文を作成してください。`
    }
  };
};
