import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Send, Loader2, Copy } from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { getStorePrompts, type StorePrompt } from "@/lib/storePrompts";
import { generateComment } from "@/lib/commentGenerator";

const ReviewReplyGenerator = () => {
  const [reviewText, setReviewText] = useState("");
  const [generatedReply, setGeneratedReply] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [storePrompts, setStorePromptsState] = useState<StorePrompt | null>(null);
  const [storeId, setStoreId] = useState<string>("");
  const { toast } = useToast();

  // Load store-specific prompts
  useEffect(() => {
    const loadStorePrompts = async () => {
      const user = auth.currentUser;
      if (!user?.email) return;

      try {
        // Get store data using email
        const storesRef = collection(db, "stores");
        const q = query(storesRef, where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const storeDoc = querySnapshot.docs[0];
          const currentStoreId = storeDoc.id;
          setStoreId(currentStoreId);
          
          // Get store's custom prompts
          const prompts = await getStorePrompts(currentStoreId);
          setStorePromptsState(prompts);
        }
      } catch (error) {
        console.error("Error loading store prompts:", error);
      }
    };

    loadStorePrompts();
  }, []);

  const handleGenerateReply = async () => {
    if (!reviewText.trim()) {
      toast({
        title: "エラー",
        description: "レビューテキストを入力してください",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      const result = await generateComment({
        formData: { reviewText },
        type: "reply",
        storePrompts: storePrompts || undefined,
        storeId: storeId,
      });
      
      setGeneratedReply(result.result);
      
      toast({
        title: "返信を生成しました",
        description: "AIによる返信が生成されました",
      });
    } catch (error) {
      console.error("Reply generation error:", error);
      toast({
        title: "エラー",
        description: "返信の生成中にエラーが発生しました",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyReply = () => {
    navigator.clipboard.writeText(generatedReply);
    toast({
      title: "コピーしました",
      description: "返信テキストをクリップボードにコピーしました",
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          任意レビューへの返信生成
        </CardTitle>
        <CardDescription className="text-sm">
          任意のレビューテキストに対してAIが返信を生成します
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            レビューテキストを入力
          </label>
          <Textarea
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="ここに返信したいレビューテキストを入力してください..."
            className="min-h-[120px]"
          />
        </div>

        <Button
          onClick={handleGenerateReply}
          disabled={isGenerating || !reviewText.trim()}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              返信を生成中...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              AI返信を生成
            </>
          )}
        </Button>

        {generatedReply && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              生成された返信
            </label>
            <div className="bg-gray-50 p-4 rounded border">
              <p className="text-sm whitespace-pre-wrap">{generatedReply}</p>
            </div>
            <Button
              variant="outline"
              onClick={handleCopyReply}
              className="mt-2"
            >
              返信をコピー
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ReviewReplyGenerator;
