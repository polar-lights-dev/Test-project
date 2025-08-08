import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Save, RefreshCw, FileText, MessageSquare, Plus, X, Settings, Search, Store, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  getStorePrompts, 
  saveStorePrompts, 
  getDefaultPrompts, 
  getPromptTemplates,
  getAllStorePrompts,
  type StorePrompt 
} from '@/lib/storePrompts';
import { getStoreByStoreId } from '@/lib/storeUtils';

interface StorePromptWithInfo extends StorePrompt {
  storeName?: string;
  storeEmail?: string;
}

export default function GlobalPromptManagement() {
  const [stores, setStores] = useState<StorePromptWithInfo[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string; details?: string } | null>(null);
  const { toast } = useToast();
  
  // 選択された店舗のプロンプト設定
  const [currentPrompts, setCurrentPrompts] = useState<StorePrompt | null>(null);
  const [reviewPrompt, setReviewPrompt] = useState('');
  const [replyPrompt, setReplyPrompt] = useState('');
  
  // 文字数設定の状態
  const [reviewMinLength, setReviewMinLength] = useState(200);
  const [reviewMaxLength, setReviewMaxLength] = useState(300);
  const [replyMinLength, setReplyMinLength] = useState(100);
  const [replyMaxLength, setReplyMaxLength] = useState(200);
  
  // キーワード設定の状態
  const [reviewKeywords, setReviewKeywords] = useState<string[]>([]);
  const [replyKeywords, setReplyKeywords] = useState<string[]>([]);
  const [newReviewKeyword, setNewReviewKeyword] = useState('');
  const [newReplyKeyword, setNewReplyKeyword] = useState('');

  const defaultPrompts = getDefaultPrompts();
  const promptTemplates = getPromptTemplates();

  useEffect(() => {
    loadAllStorePrompts();
  }, []);

  useEffect(() => {
    if (selectedStoreId) {
      // Clear any existing message when selecting a new store
      setMessage(null);
      loadSelectedStorePrompts();
    }
  }, [selectedStoreId]);

  const loadAllStorePrompts = async () => {
    try {
      setIsLoading(true);
      // 全店舗のプロンプト設定を取得
      const allPrompts = await getAllStorePrompts();
      
      // 店舗情報を取得して統合
      const promptsWithInfo: StorePromptWithInfo[] = [];
      let skippedCount = 0;
      let errorCount = 0;
      
      for (const prompt of allPrompts) {
        try {
          // storeIdの検証
          if (!prompt.storeId || typeof prompt.storeId !== 'string' || prompt.storeId.trim() === '') {
            console.warn('Invalid storeId in prompt data:', prompt);
            skippedCount++;
            continue; // このプロンプトをスキップ
          }
          
          const storeInfo = await getStoreByStoreId(prompt.storeId);
          if (storeInfo) {
            promptsWithInfo.push({
              ...prompt,
              storeName: storeInfo.name,
              storeEmail: storeInfo.email
            });
          } else {
            // 店舗情報が見つからない場合でも、プロンプトデータは表示
            promptsWithInfo.push({
              ...prompt,
              storeName: '店舗情報なし',
              storeEmail: '情報なし'
            });
            errorCount++;
          }
        } catch (error) {
          console.warn(`Failed to get store info for ${prompt.storeId}:`, error);
          // エラーが発生しても、プロンプトデータは表示
          promptsWithInfo.push({
            ...prompt,
            storeName: 'エラー',
            storeEmail: 'エラー'
          });
          errorCount++;
        }
      }
      
      setStores(promptsWithInfo);
      
      // エラーの場合のみメッセージを表示
      if (errorCount > 0) {
        toast({
          title: "読み込みエラー",
          description: `${errorCount}件の店舗情報の取得に失敗しました。`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error loading store prompts:', error);
      toast({
        title: "読み込みエラー",
        description: "店舗プロンプト設定の読み込みに失敗しました。",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSelectedStorePrompts = async () => {
    try {
      if (!selectedStoreId) return;

      const prompts = await getStorePrompts(selectedStoreId);
      const selectedStore = stores.find(s => s.storeId === selectedStoreId);
      const storeName = selectedStore?.storeName || selectedStoreId;
      
      if (prompts) {
        setCurrentPrompts(prompts);
        setReviewPrompt(prompts.reviewPrompt);
        setReplyPrompt(prompts.replyPrompt);
        
        // 文字数設定を読み込み
        setReviewMinLength(prompts.reviewMinLength || defaultPrompts.reviewMinLength);
        setReviewMaxLength(prompts.reviewMaxLength || defaultPrompts.reviewMaxLength);
        setReplyMinLength(prompts.replyMinLength || defaultPrompts.replyMinLength);
        setReplyMaxLength(prompts.replyMaxLength || defaultPrompts.replyMaxLength);
        
        // キーワード設定を読み込み
        setReviewKeywords(prompts.reviewKeywords || defaultPrompts.reviewKeywords);
        setReplyKeywords(prompts.replyKeywords || defaultPrompts.replyKeywords);
      } else {
        // デフォルト設定を使用
        setCurrentPrompts(null);
        setReviewPrompt(defaultPrompts.reviewPrompt);
        setReplyPrompt(defaultPrompts.replyPrompt);
        setReviewMinLength(defaultPrompts.reviewMinLength);
        setReviewMaxLength(defaultPrompts.reviewMaxLength);
        setReplyMinLength(defaultPrompts.replyMinLength);
        setReplyMaxLength(defaultPrompts.replyMaxLength);
        setReviewKeywords(defaultPrompts.reviewKeywords);
        setReplyKeywords(defaultPrompts.replyKeywords);
      }
    } catch (error) {
      console.error('Error loading selected store prompts:', error);
      toast({
        title: "読み込みエラー",
        description: "選択された店舗のプロンプト設定の読み込みに失敗しました。",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    try {
      // Clear any existing message at the start
      setMessage(null);
      
      if (!selectedStoreId) {
        toast({
          title: "店舗未選択",
          description: "プロンプト設定を保存する店舗を選択してください。",
          variant: "destructive",
        });
        setMessage({ type: 'error', text: '店舗を選択してください' });
        return;
      }

      const selectedStore = stores.find(s => s.storeId === selectedStoreId);
      const storeName = selectedStore?.storeName || selectedStoreId;

      setIsSaving(true);
      await saveStorePrompts(selectedStoreId, {
        reviewPrompt,
        replyPrompt,
        reviewMinLength,
        reviewMaxLength,
        replyMinLength,
        replyMaxLength,
        reviewKeywords,
        replyKeywords
      });
      
      toast({
        title: "保存完了",
        description: `${storeName}のプロンプト設定を正常に保存しました`,
        variant: "default",
      });
      
      setMessage({ 
        type: 'success', 
        text: `${storeName}のプロンプト設定を保存しました`,
        details: '口コミ・返信プロンプト、文字数設定、キーワード設定を保存しました'
      });
      
      await loadSelectedStorePrompts(); // 再読み込み
      await loadAllStorePrompts(); // リストも更新
    } catch (error) {
      console.error('Error saving prompts:', error);
      toast({
        title: "保存エラー",
        description: "プロンプト設定の保存に失敗しました。",
        variant: "destructive",
      });
      setMessage({ type: 'error', text: 'プロンプト設定の保存に失敗しました' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReload = async () => {
    // Clear any existing message before reloading
    setMessage(null);
    await loadSelectedStorePrompts();
  };

  const handleResetToDefault = () => {
    // Clear any existing message when resetting
    setMessage(null);
    
    setReviewPrompt(defaultPrompts.reviewPrompt);
    setReplyPrompt(defaultPrompts.replyPrompt);
    setReviewMinLength(defaultPrompts.reviewMinLength);
    setReviewMaxLength(defaultPrompts.reviewMaxLength);
    setReplyMinLength(defaultPrompts.replyMinLength);
    setReplyMaxLength(defaultPrompts.replyMaxLength);
    setReviewKeywords(defaultPrompts.reviewKeywords);
    setReplyKeywords(defaultPrompts.replyKeywords);
  };

  const handleApplyTemplate = (templateKey: string) => {
    // Clear any existing message when applying template
    setMessage(null);
    
    const template = promptTemplates[templateKey as keyof typeof promptTemplates];
    if (template) {
      setReviewPrompt(template.reviewPrompt);
      setReplyPrompt(template.replyPrompt);
    }
  };

  const handlePreview = (type: 'review' | 'reply') => {
    const prompt = type === 'review' ? reviewPrompt : replyPrompt;
    const sampleData = {
      menu_1: 'ハンバーガー',
      taste_1: 'ジューシー',
      service_rating: 'とても良い',
      location: '渋谷'
    };
    
    const previewText = prompt.replace('{formData}', JSON.stringify(sampleData, null, 2));
    alert(`プレビュー (${type === 'review' ? '口コミ' : '返信'}):\n\n${previewText}`);
  };

  // キーワード追加・削除の関数
  const addReviewKeyword = () => {
    if (newReviewKeyword.trim() && !reviewKeywords.includes(newReviewKeyword.trim())) {
      setReviewKeywords([...reviewKeywords, newReviewKeyword.trim()]);
      setNewReviewKeyword('');
    }
  };

  const removeReviewKeyword = (keyword: string) => {
    setReviewKeywords(reviewKeywords.filter(k => k !== keyword));
  };

  const addReplyKeyword = () => {
    if (newReplyKeyword.trim() && !replyKeywords.includes(newReplyKeyword.trim())) {
      setReplyKeywords([...replyKeywords, newReplyKeyword.trim()]);
      setNewReplyKeyword('');
    }
  };

  const removeReplyKeyword = (keyword: string) => {
    setReplyKeywords(replyKeywords.filter(k => k !== keyword));
  };

  // フィルタリングされた店舗リスト
  const filteredStores = stores.filter(store => 
    store.storeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    store.storeEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    store.storeId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">店舗プロンプト設定を読み込み中...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">全体プロンプト管理</h2>
          <p className="text-muted-foreground">
            全店舗のAIプロンプト設定を一括管理できます
          </p>
        </div>
      </div>

      {message && (
        <Alert className={message.type === 'error' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}>
          <AlertDescription className={message.type === 'error' ? 'text-red-800' : 'text-green-800'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 店舗リスト */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5" />
                店舗一覧
              </CardTitle>
              <CardDescription>
                プロンプト設定を管理する店舗を選択してください
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 検索機能 */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="店舗名、メール、IDで検索..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* 店舗リスト */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredStores.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    店舗が見つかりません
                  </div>
                ) : (
                  filteredStores.map((store) => (
                    <div
                      key={store.storeId}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedStoreId === store.storeId
                          ? 'border-brand-500 bg-brand-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedStoreId(store.storeId)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {store.storeName || '店舗名なし'}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {store.storeEmail || store.storeId}
                          </div>
                        </div>
                        <Badge variant={store.reviewPrompt ? 'default' : 'secondary'} className="text-xs">
                          {store.reviewPrompt ? 'カスタム' : 'デフォルト'}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* プロンプト設定 */}
        <div className="lg:col-span-2">
          {selectedStoreId ? (
            <div className="space-y-6">
              {/* 選択された店舗情報 */}
              <Card>
                <CardHeader>
                  <CardTitle>
                    選択中: {stores.find(s => s.storeId === selectedStoreId)?.storeName || selectedStoreId}
                  </CardTitle>
                  <CardDescription>
                    {stores.find(s => s.storeId === selectedStoreId)?.storeEmail}
                  </CardDescription>
                </CardHeader>
              </Card>

              {/* プロンプト設定タブ */}
              <Tabs defaultValue="review" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="review" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    口コミプロンプト
                  </TabsTrigger>
                  <TabsTrigger value="reply" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    返信プロンプト
                  </TabsTrigger>
                  <TabsTrigger value="length" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    文字数設定
                  </TabsTrigger>
                  <TabsTrigger value="keywords" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    キーワード設定
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="review" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>口コミ生成プロンプト</CardTitle>
                      <CardDescription>
                        お客様の口コミ生成に使用されるプロンプトを設定します。
                        {'{formData}'} プレースホルダーでフォームデータを挿入できます。
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="review-prompt">プロンプト内容</Label>
                        <Textarea
                          id="review-prompt"
                          value={reviewPrompt}
                          onChange={(e) => setReviewPrompt(e.target.value)}
                          placeholder="口コミ生成用のプロンプトを入力してください..."
                          className="min-h-[200px] font-mono text-sm"
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreview('review')}
                        >
                          プレビュー
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReviewPrompt(defaultPrompts.reviewPrompt)}
                        >
                          デフォルトに戻す
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="reply" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>返信生成プロンプト</CardTitle>
                      <CardDescription>
                        店舗側の返信生成に使用されるプロンプトを設定します。
                        {'{formData}'} プレースホルダーでフォームデータを挿入できます。
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="reply-prompt">プロンプト内容</Label>
                        <Textarea
                          id="reply-prompt"
                          value={replyPrompt}
                          onChange={(e) => setReplyPrompt(e.target.value)}
                          placeholder="返信生成用のプロンプトを入力してください..."
                          className="min-h-[200px] font-mono text-sm"
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreview('reply')}
                        >
                          プレビュー
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReplyPrompt(defaultPrompts.replyPrompt)}
                        >
                          デフォルトに戻す
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="length" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>文字数設定</CardTitle>
                      <CardDescription>
                        生成される口コミと返信の文字数を設定します。
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* 口コミ文字数設定 */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-lg">口コミ文字数</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="review-min-length">最小文字数</Label>
                              <Input
                                id="review-min-length"
                                type="number"
                                min="50"
                                max="500"
                                value={reviewMinLength}
                                onChange={(e) => setReviewMinLength(Number(e.target.value))}
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="review-max-length">最大文字数</Label>
                              <Input
                                id="review-max-length"
                                type="number"
                                min="100"
                                max="1000"
                                value={reviewMaxLength}
                                onChange={(e) => setReviewMaxLength(Number(e.target.value))}
                                className="w-full"
                              />
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            現在の設定: {reviewMinLength}〜{reviewMaxLength}文字
                          </div>
                        </div>

                        {/* 返信文字数設定 */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-lg">返信文字数</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="reply-min-length">最小文字数</Label>
                              <Input
                                id="reply-min-length"
                                type="number"
                                min="30"
                                max="300"
                                value={replyMinLength}
                                onChange={(e) => setReplyMinLength(Number(e.target.value))}
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="reply-max-length">最大文字数</Label>
                              <Input
                                id="reply-max-length"
                                type="number"
                                min="50"
                                max="500"
                                value={replyMaxLength}
                                onChange={(e) => setReplyMaxLength(Number(e.target.value))}
                                className="w-full"
                              />
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            現在の設定: {replyMinLength}〜{replyMaxLength}文字
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="keywords" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>キーワード設定</CardTitle>
                      <CardDescription>
                        生成される口コミと返信に含めたいキーワードを設定します。
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* 口コミキーワード設定 */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-lg">口コミキーワード</h4>
                          <div className="space-y-2">
                            <Label htmlFor="new-review-keyword">新しいキーワード</Label>
                            <div className="flex gap-2">
                              <Input
                                id="new-review-keyword"
                                value={newReviewKeyword}
                                onChange={(e) => setNewReviewKeyword(e.target.value)}
                                placeholder="キーワードを入力..."
                                className="flex-1"
                                onKeyPress={(e) => e.key === 'Enter' && addReviewKeyword()}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={addReviewKeyword}
                                disabled={!newReviewKeyword.trim()}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>設定済みキーワード</Label>
                            <div className="flex flex-wrap gap-2">
                              {reviewKeywords.map((keyword, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                  {keyword}
                                  <button
                                    onClick={() => removeReviewKeyword(keyword)}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </Badge>
                              ))}
                              {reviewKeywords.length === 0 && (
                                <span className="text-sm text-muted-foreground">キーワードが設定されていません</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 返信キーワード設定 */}
                        <div className="space-y-4">
                          <h4 className="font-semibold text-lg">返信キーワード</h4>
                          <div className="space-y-2">
                            <Label htmlFor="new-reply-keyword">新しいキーワード</Label>
                            <div className="flex gap-2">
                              <Input
                                id="new-reply-keyword"
                                value={newReplyKeyword}
                                onChange={(e) => setNewReplyKeyword(e.target.value)}
                                placeholder="キーワードを入力..."
                                className="flex-1"
                                onKeyPress={(e) => e.key === 'Enter' && addReplyKeyword()}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={addReplyKeyword}
                                disabled={!newReplyKeyword.trim()}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>設定済みキーワード</Label>
                            <div className="flex flex-wrap gap-2">
                              {replyKeywords.map((keyword, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                  {keyword}
                                  <button
                                    onClick={() => removeReplyKeyword(keyword)}
                                    className="ml-1 hover:text-red-500"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </Badge>
                              ))}
                              {replyKeywords.length === 0 && (
                                <span className="text-sm text-muted-foreground">キーワードが設定されていません</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* テンプレート */}
              <Card>
                <CardHeader>
                  <CardTitle>テンプレート</CardTitle>
                  <CardDescription>
                    事前定義されたテンプレートから選択して素早く設定できます
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(promptTemplates).map(([key, template]) => (
                      <div key={key} className="border rounded-lg p-4">
                        <h4 className="font-semibold capitalize mb-2">{key}</h4>
                        <p className="text-sm text-muted-foreground mb-3">
                          {key === 'casual' && '親しみやすいカジュアルな口調'}
                          {key === 'formal' && '丁寧で上品な口調'}
                          {key === 'detailed' && '詳細で具体的な内容'}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApplyTemplate(key)}
                          className="w-full"
                        >
                          適用
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Separator />

              {/* 操作ボタン */}
              <div className="flex gap-4">
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      保存中...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      保存
                    </>
                  )}
                </Button>
                
                <Button variant="outline" onClick={handleResetToDefault}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  デフォルトにリセット
                </Button>
                
                <Button variant="outline" onClick={handleReload}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  再読み込み
                </Button>
              </div>
            </div>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center p-8">
                <div className="text-center">
                  <Store className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">店舗を選択してください</h3>
                  <p className="text-gray-500">
                    左側の店舗リストからプロンプト設定を管理したい店舗を選択してください
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
