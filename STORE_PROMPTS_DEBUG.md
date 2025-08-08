# StorePromptSettings Debug Guide

## Issue Resolution

### Problem
```
StorePromptSettings: Invalid storeId, skipping load: undefined
```

### Root Cause
The `StorePromptSettings` component was being used without passing the required `storeId` prop.

### Solution Applied

1. **Fixed StoreDashboard.tsx**
   ```tsx
   // Before
   <StorePromptSettings />
   
   // After
   <StorePromptSettings storeId={storeData?.id} />
   ```

2. **Enhanced Error Handling in StorePromptSettings.tsx**
   ```tsx
   // Show loading if storeId is not yet available
   if (!storeId) {
     return (
       <div className="flex items-center justify-center p-8">
         <Loader2 className="h-8 w-8 animate-spin" />
         <span className="ml-2">店舗情報を読み込み中...</span>
       </div>
     );
   }
   ```

3. **Improved useEffect Logic**
   ```tsx
   useEffect(() => {
     if (storeId && typeof storeId === 'string' && storeId.trim() !== '') {
       loadStorePrompts();
     } else if (storeId === undefined) {
       // Don't log warning for undefined during initial load
       return;
     } else {
       console.warn('StorePromptSettings: Invalid storeId, skipping load:', storeId);
     }
   }, [storeId]);
   ```

## New Features Added

### 1. **文字数設定 (Length Settings)**
- **口コミ文字数**: 最小・最大文字数を設定可能
- **返信文字数**: 最小・最大文字数を設定可能
- **デフォルト値**:
  - 口コミ: 200〜300文字
  - 返信: 100〜200文字

### 2. **キーワード設定 (Keyword Settings)**
- **口コミキーワード**: 生成される口コミに含めたいキーワード
- **返信キーワード**: 生成される返信に含めたいキーワード
- **デフォルトキーワード**:
  - 口コミ: ['おいしい', '美味しい', '満足', 'おすすめ', 'また来たい']
  - 返信: ['ありがとうございます', '感謝', 'お待ちしております', 'ご来店']

### 3. **UI Components**
- **4つのタブ**: 口コミプロンプト、返信プロンプト、文字数設定、キーワード設定
- **リアルタイム表示**: 現在の設定値を表示
- **キーワード管理**: 追加・削除機能付き

## How It Works Now

### 1. **Initial Load**
- `storeData` is `null` initially
- `storeId` prop is `undefined`
- Component shows loading spinner
- No console warnings

### 2. **After Store Data Loads**
- `storeData.id` contains the store's document ID
- `storeId` prop receives the valid ID
- Component loads store-specific prompts and settings
- If no custom settings exist, shows default settings

### 3. **Settings Integration**
- **文字数制限**: AI生成時にプロンプトに文字数制限を追加
- **キーワード**: AI生成時にプロンプトにキーワード要求を追加
- **max_tokens**: OpenAI APIのmax_tokensを文字数設定に基づいて調整

### 4. **Error States**
- **Invalid ID**: Shows error message with ID details
- **Network Error**: Shows error message
- **Missing Store**: Shows appropriate error

## Testing the Fix

### 1. **Check Console**
- Should see no more "Invalid storeId" warnings
- Should see "店舗情報を読み込み中..." during initial load

### 2. **Check UI**
- Should see loading spinner initially
- Should see 4 tabs: 口コミプロンプト、返信プロンプト、文字数設定、キーワード設定
- Should see "カスタム設定" or "デフォルト設定" badge

### 3. **Test Functionality**
- **プロンプト設定**: Try saving custom prompts
- **文字数設定**: Adjust min/max lengths and verify display
- **キーワード設定**: Add/remove keywords and verify badges
- **テンプレート**: Try applying templates
- **プレビュー**: Try previewing prompts
- **リセット**: Try resetting to defaults

### 4. **Test AI Generation**
- **文字数制限**: Verify generated text respects length settings
- **キーワード**: Verify generated text includes specified keywords
- **プロンプト**: Verify custom prompts are used

## Database Structure

### Firestore Collections

#### `store-prompts` Collection
```javascript
{
  "store-doc-id": {
    "storeId": "store-doc-id",
    "reviewPrompt": "Custom review prompt...",
    "replyPrompt": "Custom reply prompt...",
    "reviewMinLength": 200,
    "reviewMaxLength": 300,
    "replyMinLength": 100,
    "replyMaxLength": 200,
    "reviewKeywords": ["おいしい", "美味しい", "満足"],
    "replyKeywords": ["ありがとうございます", "感謝"],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

## Future Prevention

### 1. **TypeScript Strict Mode**
```tsx
interface StorePromptSettingsProps {
  storeId: string; // Remove optional to force required prop
}
```

### 2. **Prop Validation**
```tsx
if (!storeId) {
  throw new Error('StorePromptSettings requires storeId prop');
}
```

### 3. **Default Props**
```tsx
StorePromptSettings.defaultProps = {
  storeId: undefined
};
```

## Debug Commands

### Check Store Data
```javascript
// In browser console
console.log('Store Data:', storeData);
console.log('Store ID:', storeData?.id);
```

### Check Component Props
```javascript
// In React DevTools
// Look for StorePromptSettings component
// Check storeId prop value
```

### Check Firestore
```javascript
// In Firebase Console
// Go to Firestore > store-prompts collection
// Verify document exists with correct ID and settings
```

### Check AI Generation
```javascript
// In browser console
// Check if length and keyword constraints are applied
console.log('Generated text length:', result.length);
console.log('Contains keywords:', keywords.some(k => result.includes(k)));
```

## Common Issues

### 1. **Store ID Mismatch**
- Document ID ≠ `id` field
- Solution: Ensure `id` field is set to document ID

### 2. **Permission Issues**
- Firestore security rules blocking access
- Solution: Check security rules for `store-prompts` collection

### 3. **Network Issues**
- Firestore connection problems
- Solution: Check internet connection and Firebase status

### 4. **Component Not Mounting**
- Parent component not rendering
- Solution: Check tab activation and component hierarchy

### 5. **Settings Not Applied**
- AI generation not using custom settings
- Solution: Check if storePrompts are being passed correctly

### 6. **Length Constraints Not Working**
- Generated text doesn't respect length settings
- Solution: Check if max_tokens is being calculated correctly

### 7. **Keywords Not Included**
- Generated text doesn't include specified keywords
- Solution: Check if keywords are being added to prompt correctly
