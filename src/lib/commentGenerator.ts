import { db } from './firebase';
import { doc, addDoc, collection, serverTimestamp, updateDoc } from 'firebase/firestore';
import OpenAI from 'openai';
import { isOpenAIConfigured, getOpenAIConfig } from './config';
import { getStorePrompts, getDefaultPrompts } from './storePrompts';

// Initialize OpenAI if configured
let openai: OpenAI | null = null;
try {
  if (isOpenAIConfigured()) {
    const config = getOpenAIConfig();
    if (config.apiKey) {
      openai = new OpenAI({ 
        apiKey: config.apiKey,
        dangerouslyAllowBrowser: true // Required for browser usage
      });
    }
  }
} catch (error) {
  console.warn('OpenAI configuration error:', error);
  openai = null;
}

// Utility function to remove undefined values from objects
const cleanObjectForFirestore = (obj: any): any => {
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

// Fallback functions for when OpenAI is not available
const generateFallbackReview = (formData: any): string => {
  const menuItems = [];
  const ratings = [];
  const experiences = [];
  
  Object.entries(formData).forEach(([key, value]) => {
    if (key.includes('menu') && value) menuItems.push(value);
    if (key.includes('rating') && value) ratings.push(value);
    if (key.includes('experience') && value) experiences.push(value);
  });

  const menuText = menuItems.length > 0 ? menuItems.join('、') : 'お料理';
  const ratingText = ratings.length > 0 ? `評価は${ratings.join('、')}でした` : 'とても満足でした';
  const experienceText = experiences.length > 0 ? experiences.join('、') : '素晴らしい体験でした';

  return `${menuText}をいただきましたが、${ratingText}。${experienceText}。スタッフの方々の温かいおもてなしにも感動しました。また是非訪れたいと思います！`;
};

const generateFallbackReply = (formData: any): string => {
  const hasNegativeFeedback = Object.values(formData).some(value => 
    typeof value === 'string' && (value.includes('悪い') || value.includes('不満') || value.includes('改善'))
  );

  if (hasNegativeFeedback) {
    return `貴重なご意見をいただき、ありがとうございます。ご指摘いただいた点について、スタッフ一同で改善に取り組んでまいります。今後もより良いサービスを提供できるよう努めてまいります。またのご来店を心よりお待ちしております。`;
  } else {
    return `温かいお言葉をいただき、ありがとうございます。お客様に喜んでいただけて、スタッフ一同大変嬉しく思っております。今後もお客様に満足していただけるサービスを提供できるよう努めてまいります。またのご来店を心よりお待ちしております。`;
  }
};

export interface CommentGenerationRequest {
  formData: any;
  type: 'user' | 'reply';
  storePrompts?: {
    reviewPrompt?: string;
    replyPrompt?: string;
    reviewMinLength?: number;
    reviewMaxLength?: number;
    replyMinLength?: number;
    replyMaxLength?: number;
    reviewKeywords?: string[];
    replyKeywords?: string[];
  };
  storeId?: string;
}

export interface CommentGenerationResponse {
  result: string;
  timestamp: any;
  requestId: string;
}

// Simple comment generation using predefined templates
const generateSimpleComment = (formData: any, type: 'user' | 'reply'): string => {
  if (type === 'user') {
    // Extract key information from form data
    const menuItems = Object.entries(formData)
      .filter(([key, value]) => key.includes('menu') && value)
      .map(([_, value]) => value)
      .join('、');
    
    const tasteFeatures = Object.entries(formData)
      .filter(([key, value]) => key.includes('taste') && value)
      .map(([_, value]) => value)
      .join('、');
    
    const serviceRating = Object.entries(formData)
      .find(([key, value]) => key.includes('service') && value)?.[1] || '良好';
    
    const location = Object.entries(formData)
      .find(([key, value]) => key.includes('location') && value)?.[1] || 'この地域';
    
    return `${location}にある素敵なお店でした！${menuItems}を注文しましたが、${tasteFeatures}でとても美味しかったです。店員さんの接客も${serviceRating}で、リラックスできる雰囲気でした。また来たいと思います！`;
  } else {
    return `ご来店いただき、ありがとうございました。お客様の温かいお言葉をいただき、スタッフ一同大変嬉しく思っております。今後もより良いサービスを提供できるよう努めてまいります。またのご来店を心よりお待ちしております。`;
  }
};

export const generateComment = async (request: CommentGenerationRequest): Promise<CommentGenerationResponse> => {
  try {
    // Clean the form data to remove undefined values
    const cleanedFormData = cleanObjectForFirestore(request.formData);
    
    // Get store-specific prompts if storeId is provided
    let storePrompts = request.storePrompts;
    if (request.storeId && !storePrompts) {
      try {
        const storePromptData = await getStorePrompts(request.storeId);
        if (storePromptData) {
          storePrompts = {
            reviewPrompt: storePromptData.reviewPrompt,
            replyPrompt: storePromptData.replyPrompt
          };
        }
      } catch (error) {
        console.warn('Failed to get store prompts, using defaults:', error);
      }
    }
    
    // Create a log entry in Firestore for tracking
    const logData: any = {
      formData: cleanedFormData,
      type: request.type,
      timestamp: serverTimestamp(),
      status: 'processing'
    };
    
    // Only add storeId if it's defined
    if (request.storeId) {
      logData.storeId = request.storeId;
    }
    
    const logRef = await addDoc(collection(db, 'comment-generation-logs'), logData);

    // Generate comment using OpenAI
    let result = '';
    
    if (request.type === 'user') {
      // Get the appropriate prompt
      let reviewPrompt = storePrompts?.reviewPrompt;
      if (!reviewPrompt) {
        const defaultPrompts = getDefaultPrompts();
        reviewPrompt = defaultPrompts.reviewPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      } else {
        reviewPrompt = reviewPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      }

      // Add length and keyword constraints to prompt
      const defaultPrompts = getDefaultPrompts();
      const minLength = storePrompts?.reviewMinLength || defaultPrompts.reviewMinLength;
      const maxLength = storePrompts?.reviewMaxLength || defaultPrompts.reviewMaxLength;
      const keywords = storePrompts?.reviewKeywords || defaultPrompts.reviewKeywords;
      
      if (minLength && maxLength) {
        reviewPrompt += `\n\n文字数制限: ${minLength}〜${maxLength}文字で作成してください。`;
      }
      
      if (keywords && keywords.length > 0) {
        reviewPrompt += `\n\n以下のキーワードを自然に含めてください: ${keywords.join('、')}`;
      }

      if (openai) {
        try {
          const config = getOpenAIConfig();
          const completion = await openai.chat.completions.create({
            model: config.model,
            messages: [{ role: "user", content: reviewPrompt }],
            temperature: config.temperature,
            max_tokens: Math.min(config.maxTokens.review, maxLength || 300),
          });

          result = completion.choices[0].message.content.trim();
        } catch (openaiError) {
          console.error('OpenAI API error:', openaiError);
          // Fallback to template-based generation
          result = generateSimpleComment(cleanedFormData, request.type);
        }
      } else {
        console.warn('OpenAI not configured, using fallback generation');
        result = generateSimpleComment(cleanedFormData, request.type);
      }
    } else {
      // Get the appropriate prompt
      let replyPrompt = storePrompts?.replyPrompt;
      if (!replyPrompt) {
        const defaultPrompts = getDefaultPrompts();
        replyPrompt = defaultPrompts.replyPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      } else {
        replyPrompt = replyPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      }

      // Add length and keyword constraints to prompt
      const defaultPrompts = getDefaultPrompts();
      const minLength = storePrompts?.replyMinLength || defaultPrompts.replyMinLength;
      const maxLength = storePrompts?.replyMaxLength || defaultPrompts.replyMaxLength;
      const keywords = storePrompts?.replyKeywords || defaultPrompts.replyKeywords;
      
      if (minLength && maxLength) {
        replyPrompt += `\n\n文字数制限: ${minLength}〜${maxLength}文字で作成してください。`;
      }
      
      if (keywords && keywords.length > 0) {
        replyPrompt += `\n\n以下のキーワードを自然に含めてください: ${keywords.join('、')}`;
      }

      if (openai) {
        try {
          const config = getOpenAIConfig();
          const completion = await openai.chat.completions.create({
            model: config.model,
            messages: [{ role: "user", content: replyPrompt }],
            temperature: config.temperature,
            max_tokens: Math.min(config.maxTokens.reply, maxLength || 200),
          });

          result = completion.choices[0].message.content.trim();
        } catch (openaiError) {
          console.error('OpenAI API error:', openaiError);
          // Fallback to template-based generation
          result = generateSimpleComment(cleanedFormData, request.type);
        }
      } else {
        console.warn('OpenAI not configured, using fallback generation');
        result = generateSimpleComment(cleanedFormData, request.type);
      }
    }

    // Update the log with success status and result
    await updateDoc(doc(db, 'comment-generation-logs', logRef.id), {
      status: 'completed',
      result: result
    });

    // Also store the generated comment
    const commentData: any = {
      logId: logRef.id,
      result,
      timestamp: serverTimestamp(),
      status: 'success'
    };
    
    // Only add storeId if it's defined
    if (request.storeId) {
      commentData.storeId = request.storeId;
    }
    
    await addDoc(collection(db, 'generated-comments'), commentData);

    return {
      result,
      timestamp: serverTimestamp(),
      requestId: logRef.id
    };

  } catch (error) {
    console.error('Error generating comment:', error);
    
    // Log the error in Firestore
    const errorData: any = {
      error: error instanceof Error ? error.message : 'Unknown error',
      formData: cleanObjectForFirestore(request.formData),
      type: request.type,
      timestamp: serverTimestamp()
    };
    
    // Only add storeId if it's defined
    if (request.storeId) {
      errorData.storeId = request.storeId;
    }
    
    await addDoc(collection(db, 'comment-generation-errors'), errorData);

    throw new Error('生成に失敗しました');
  }
};

// Enhanced comment generation with more sophisticated templates
export const generateEnhancedComment = async (request: CommentGenerationRequest): Promise<CommentGenerationResponse> => {
  try {
    // Clean the form data to remove undefined values
    const cleanedFormData = cleanObjectForFirestore(request.formData);
    
    // Get store-specific prompts if storeId is provided
    let storePrompts = request.storePrompts;
    if (request.storeId && !storePrompts) {
      try {
        const storePromptData = await getStorePrompts(request.storeId);
        if (storePromptData) {
          storePrompts = {
            reviewPrompt: storePromptData.reviewPrompt,
            replyPrompt: storePromptData.replyPrompt,
            reviewMinLength: storePromptData.reviewMinLength,
            reviewMaxLength: storePromptData.reviewMaxLength,
            replyMinLength: storePromptData.replyMinLength,
            replyMaxLength: storePromptData.replyMaxLength,
            reviewKeywords: storePromptData.reviewKeywords,
            replyKeywords: storePromptData.replyKeywords
          };
        }
      } catch (error) {
        console.warn('Failed to get store prompts, using defaults:', error);
      }
    }
    
    // Filter out undefined values to prevent Firestore errors
    const logData: any = {
      formData: cleanedFormData,
      type: request.type,
      timestamp: serverTimestamp(),
      status: 'processing'
    };
    
    // Only add storeId if it's defined
    if (request.storeId) {
      logData.storeId = request.storeId;
    }
    
    const logRef = await addDoc(collection(db, 'comment-generation-logs'), logData);

    let result = '';
    
    if (request.type === 'user') {
      // Generate user review using OpenAI
      let reviewPrompt = storePrompts?.reviewPrompt;
      if (!reviewPrompt) {
        const defaultPrompts = getDefaultPrompts();
        reviewPrompt = defaultPrompts.reviewPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      } else {
        reviewPrompt = reviewPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      }

      // Add length and keyword constraints to prompt
      const defaultPrompts = getDefaultPrompts();
      const minLength = storePrompts?.reviewMinLength || defaultPrompts.reviewMinLength;
      const maxLength = storePrompts?.reviewMaxLength || defaultPrompts.reviewMaxLength;
      const keywords = storePrompts?.reviewKeywords || defaultPrompts.reviewKeywords;
      
      if (minLength && maxLength) {
        reviewPrompt += `\n\n文字数制限: ${minLength}〜${maxLength}文字で作成してください。`;
      }
      
      if (keywords && keywords.length > 0) {
        reviewPrompt += `\n\n以下のキーワードを自然に含めてください: ${keywords.join('、')}`;
      }

      if (openai) {
        try {
          const config = getOpenAIConfig();
          const completion = await openai.chat.completions.create({
            model: config.model,
            messages: [{ role: "user", content: reviewPrompt }],
            temperature: config.temperature,
            max_tokens: Math.min(config.maxTokens.review, maxLength || 300),
          });

          result = completion.choices[0].message.content.trim();
        } catch (openaiError) {
          console.error('OpenAI API error:', openaiError);
          // Fallback to template-based generation
          result = generateFallbackReview(cleanedFormData);
        }
      } else {
        console.warn('OpenAI not configured, using fallback generation');
        result = generateFallbackReview(cleanedFormData);
      }
    } else {
      // Generate reply using OpenAI
      let replyPrompt = storePrompts?.replyPrompt;
      if (!replyPrompt) {
        const defaultPrompts = getDefaultPrompts();
        replyPrompt = defaultPrompts.replyPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      } else {
        replyPrompt = replyPrompt.replace('{formData}', JSON.stringify(cleanedFormData, null, 2));
      }

      // Add length and keyword constraints to prompt
      const defaultPrompts = getDefaultPrompts();
      const minLength = storePrompts?.replyMinLength || defaultPrompts.replyMinLength;
      const maxLength = storePrompts?.replyMaxLength || defaultPrompts.replyMaxLength;
      const keywords = storePrompts?.replyKeywords || defaultPrompts.replyKeywords;
      
      if (minLength && maxLength) {
        replyPrompt += `\n\n文字数制限: ${minLength}〜${maxLength}文字で作成してください。`;
      }
      
      if (keywords && keywords.length > 0) {
        replyPrompt += `\n\n以下のキーワードを自然に含めてください: ${keywords.join('、')}`;
      }

      if (openai) {
        try {
          const config = getOpenAIConfig();
          const completion = await openai.chat.completions.create({
            model: config.model,
            messages: [{ role: "user", content: replyPrompt }],
            temperature: config.temperature,
            max_tokens: Math.min(config.maxTokens.reply, maxLength || 200),
          });

          result = completion.choices[0].message.content.trim();
        } catch (openaiError) {
          console.error('OpenAI API error:', openaiError);
          // Fallback to template-based generation
          result = generateFallbackReply(cleanedFormData);
        }
      } else {
        console.warn('OpenAI not configured, using fallback generation');
        result = generateFallbackReply(cleanedFormData);
      }
    }

    // Update the log with success status and result
    await updateDoc(doc(db, 'comment-generation-logs', logRef.id), {
      status: 'completed',
      result: result
    });

    return {
      result,
      timestamp: serverTimestamp(),
      requestId: logRef.id
    };

  } catch (error) {
    console.error('Error generating enhanced comment:', error);
    throw new Error('生成に失敗しました');
  }
};
