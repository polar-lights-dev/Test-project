# 店舗固有プロンプト管理機能

## 概要

Firestoreを使用した店舗IDごとのプロンプト保存・読込機能を実装しました。各店舗が独自のAI生成プロンプトを設定でき、より個性のある口コミや返信文を生成できます。

## 機能

### 🔧 **プロンプト管理**
- **保存**: 店舗固有のプロンプトをFirestoreに保存
- **読込**: 店舗IDに基づいてプロンプトを自動取得
- **更新**: 既存プロンプトの更新
- **削除**: プロンプトの論理削除

### 📝 **プロンプトタイプ**
1. **口コミ生成プロンプト**: お客様の口コミ生成用
2. **返信生成プロンプト**: 店舗側の返信生成用

### 🎨 **テンプレート機能**
- **カジュアル**: 親しみやすい口調
- **フォーマル**: 丁寧で上品な口調  
- **詳細**: 詳細で具体的な内容

## ファイル構成

```
src/
├── lib/
│   ├── storePrompts.ts          # プロンプト管理機能
│   └── commentGenerator.ts      # コメント生成（更新済み）
├── components/
│   └── store/
│       └── StorePromptSettings.tsx  # プロンプト設定UI
└── components/
    └── DynamicSurveyForm.tsx    # フォーム（更新済み）
```

## 使用方法

### 1. プロンプト設定UIの使用

```tsx
import StorePromptSettings from '@/components/store/StorePromptSettings';

// 店舗ダッシュボードで使用
<StorePromptSettings storeId="store_123" />
```

### 2. コメント生成での自動プロンプト取得

```tsx
import { generateEnhancedComment } from '@/lib/commentGenerator';

// storeIdを指定すると自動的に店舗固有プロンプトを使用
const result = await generateEnhancedComment({
  formData: formData,
  type: "user",
  storeId: "store_123" // 店舗IDを指定
});
```

### 3. プロンプト管理API

```tsx
import { 
  getStorePrompts, 
  saveStorePrompts, 
  getDefaultPrompts,
  getPromptTemplates 
} from '@/lib/storePrompts';

// プロンプト取得
const prompts = await getStorePrompts("store_123");

// プロンプト保存
await saveStorePrompts("store_123", {
  reviewPrompt: "カスタム口コミプロンプト...",
  replyPrompt: "カスタム返信プロンプト..."
});

// デフォルトプロンプト取得
const defaults = getDefaultPrompts();

// テンプレート取得
const templates = getPromptTemplates();
```

## Firestore コレクション構造

### `store-prompts` コレクション

```javascript
{
  "store_123": {
    "storeId": "store_123",
    "reviewPrompt": "カスタム口コミプロンプト...",
    "replyPrompt": "カスタム返信プロンプト...",
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

## プレースホルダー

プロンプト内で以下のプレースホルダーが使用できます：

- `{formData}`: フォームデータ（JSON形式で自動挿入）

### 例

```javascript
// プロンプト例
const prompt = `
この内容をもとに、自然で魅力的な口コミ文を作成してください。

フォームデータ：
{formData}

自然で魅力的な口コミ文を作成してください。
`;
```

## エラーハンドリング

- プロンプト取得失敗時はデフォルトプロンプトを使用
- 保存失敗時はエラーメッセージを表示
- ネットワークエラー時は適切なフォールバック

## セキュリティ

- 店舗IDによるアクセス制御
- Firestore セキュリティルールでの保護
- 入力値の検証

## 今後の拡張予定

- [ ] プロンプトのバージョン管理
- [ ] プロンプトのA/Bテスト機能
- [ ] プロンプトの効果測定
- [ ] 複数言語対応
- [ ] プロンプトの共有機能

## トラブルシューティング

### よくある問題

1. **プロンプトが読み込まれない**
   - 店舗IDが正しく設定されているか確認
   - Firestoreの権限設定を確認

2. **保存に失敗する**
   - ネットワーク接続を確認
   - Firestoreのセキュリティルールを確認

3. **デフォルトプロンプトが使用される**
   - 店舗固有プロンプトが保存されているか確認
   - 店舗IDが正しく渡されているか確認
