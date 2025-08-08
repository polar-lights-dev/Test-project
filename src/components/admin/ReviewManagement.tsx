import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ReviewResult } from "@/types/review";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, doc, updateDoc, query, orderBy, where, getDocs } from "firebase/firestore";
import { auth } from "@/lib/firebase";
import { getStorePrompts, type StorePrompt } from "@/lib/storePrompts";
import { generateComment } from "@/lib/commentGenerator";

type ReviewWithMetadata = ReviewResult & {
  id: string;
  timestamp: string;
  customerName: string;
  flagged: boolean;
  surveyData?: any;
};

const ReviewManagement = () => {
  const [reviews, setReviews] = useState<ReviewWithMetadata[]>([]);
  const [selectedReview, setSelectedReview] =
    useState<ReviewWithMetadata | null>(null);
  const [editedReply, setEditedReply] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [storePrompts, setStorePrompts] = useState<StorePrompt | null>(null);
  const [storeId, setStoreId] = useState<string>("");
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);

  // Load store information and prompts
  useEffect(() => {
    const loadStoreInfo = async () => {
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
          setStorePrompts(prompts);
        }
      } catch (error) {
        console.error("Error loading store info:", error);
      }
    };

    loadStoreInfo();
  }, []);

  useEffect(() => {
    // Subscribe to reviews collection
    const reviewsRef = collection(db, "reviews");
    const q = query(reviewsRef, orderBy("timestamp", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ReviewWithMetadata[];
      
      setReviews(reviewsData);
    });

    return () => unsubscribe();
  }, []);

  const getMockData = (): ReviewWithMetadata[] => {
    return [
      {
        id: "1",
        timestamp: "2025-05-23 10:30",
        reviewText:
          "初めて来店しましたが、スタッフの対応がとても丁寧で気持ちよく食事ができました。濃厚つけ麺は驚くほど深みのある味わいで、魚介の風味と完璧にマッチしていました。特に麺の食感が素晴らしく、コシがありながらも滑らかな口当たりが印象的でした。五反田エリアで間違いなく最高のラーメン店です！また必ず訪れたいと思います。",
        replyText:
          "この度は当店にご来店いただき、誠にありがとうございます。スタッフの対応や濃厚つけ麺についてお褒めの言葉をいただき、大変嬉しく思います。麺の食感にもご満足いただけたようで何よりです。またのご来店を心よりお待ちしております。",
        rating: "とても満足",
        customerName: "匿名",
        flagged: false,
      },
      {
        id: "2",
        timestamp: "2025-05-22 15:45",
        reviewText:
          "何度も来店していますが、今回も美味しかったです。飛魚そばの香りが最高です。五反田の中でもトップクラスの味だと思います。",
        replyText:
          "いつもご来店いただき、誠にありがとうございます。飛魚そばをお気に入りいただき大変光栄です。お客様のようなリピーターの方々に支えられ、日々精進しております。またのご来店を心よりお待ちしております。",
        rating: "満足",
        customerName: "常連客",
        flagged: false,
      },
    ];
  };

  // Filter reviews based on active filter
  const getFilteredReviews = () => {
    switch (activeFilter) {
      case "flagged":
        return reviews.filter((review) => review.flagged);
      case "no-reply":
        return reviews.filter(
          (review) => !review.replyText || review.replyText.trim() === ""
        );
      default:
        return reviews;
    }
  };

  const filteredReviews = getFilteredReviews();

  const handleReviewSelect = (review: ReviewWithMetadata) => {
    setSelectedReview(review);
    setEditedReply(review.replyText || "");
  };

  const handleSaveReply = async () => {
    if (!selectedReview) return;

    try {
      const reviewRef = doc(db, "reviews", selectedReview.id);
      await updateDoc(reviewRef, {
        replyText: editedReply
      });

      setSelectedReview({ ...selectedReview, replyText: editedReply });

      toast({
        title: "返信が保存されました",
        description: "レビューへの返信が更新されました",
      });
    } catch (error) {
      console.error("Error saving reply:", error);
      toast({
        title: "エラー",
        description: "返信の保存に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleToggleFlag = async (id: string) => {
    try {
      const reviewRef = doc(db, "reviews", id);
      const review = reviews.find(r => r.id === id);
      
      if (review) {
        await updateDoc(reviewRef, {
          flagged: !review.flagged
        });

        if (selectedReview && selectedReview.id === id) {
          setSelectedReview({
            ...selectedReview,
            flagged: !selectedReview.flagged,
          });
        }

        toast({
          title: "レビューの状態が変更されました",
          description: `レビューが${!review.flagged ? "フラグ付き" : "通常"}に設定されました`,
        });
      }
    } catch (error) {
      console.error("Error toggling flag:", error);
      toast({
        title: "エラー",
        description: "フラグの更新に失敗しました",
        variant: "destructive",
      });
    }
  };

  const generateAIReply = async () => {
    if (!selectedReview) return;

    setIsGenerating(true); // Start loading
    try {
      const result = await generateComment({
        formData: selectedReview.reviewText,
        type: "reply",
        storePrompts: storePrompts || undefined,
        storeId: storeId,
      });

      setEditedReply(result.result || "AI生成に失敗しました");
    } catch (err) {
      console.error("生成失敗:", err);
      setEditedReply("AI生成に失敗しました");
    } finally {
      setIsGenerating(false); // Stop loading
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "コピーしました",
      description: "テキストがクリップボードにコピーされました",
    });
  };

  const handleCSVExport = () => {
    try {
      const headers = ["日時", "評価", "レビュー", "返信", "フラグ", "顧客名"];

      const csvData = [
        headers.join(","),
        ...filteredReviews.map((review) =>
          [
            review.timestamp,
            review.rating || "",
            review.reviewText,
            review.replyText || "",
            review.flagged ? "あり" : "なし",
            review.customerName,
          ]
            .map((field) => `"${String(field).replace(/"/g, '""')}"`)
            .join(",")
        ),
      ].join("\n");

      const blob = new Blob(["\ufeff" + csvData], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute(
        "download",
        `reviews-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSVエクスポート完了",
        description: "レビューデータがダウンロードされました",
      });
    } catch (error) {
      console.error("CSV export error:", error);
      toast({
        title: "エクスポートエラー",
        description: "CSVの作成に失敗しました",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 px-3 sm:px-6">
      <div className="flex justify-between items-center">
        <h2 className="text-base sm:text-lg font-semibold">レビュー管理</h2>
        <Button
          variant="outline"
          className="text-xs sm:text-sm"
          onClick={handleCSVExport}
        >
          CSVエクスポート
        </Button>
      </div>

      <div className="flex flex-col md:grid md:grid-cols-2 gap-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">レビュー一覧</CardTitle>
            <CardDescription className="text-sm">
              生成されたレビューを表示・管理します
            </CardDescription>
            <Tabs value={activeFilter} onValueChange={setActiveFilter}>
              <TabsList className="mb-2 flex-wrap">
                <TabsTrigger value="all">全て ({reviews.length})</TabsTrigger>
                <TabsTrigger value="flagged">
                  フラグ付き ({reviews.filter((r) => r.flagged).length})
                </TabsTrigger>
                <TabsTrigger value="no-reply">
                  未返信 (
                  {
                    reviews.filter(
                      (r) => !r.replyText || r.replyText.trim() === ""
                    ).length
                  }
                  )
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
            {filteredReviews.map((review) => (
              <div
                key={review.id}
                className={`border rounded-md p-4 cursor-pointer transition-all hover:shadow-md ${
                  selectedReview?.id === review.id
                    ? "border-brand-500 bg-brand-50"
                    : "border-gray-200"
                }`}
                onClick={() => handleReviewSelect(review)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={review.flagged ? "destructive" : "outline"}
                      className="text-xs"
                    >
                      {review.rating}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {review.timestamp}
                    </span>
                  </div>
                  <Badge
                    variant={review.replyText ? "secondary" : "outline"}
                    className="text-xs"
                  >
                    {review.replyText ? "返信済み" : "未返信"}
                  </Badge>
                </div>
                <p className="text-sm line-clamp-3 mb-1">{review.reviewText}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs text-gray-600">
                    {review.customerName}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 sm:h-8 text-xs sm:text-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFlag(review.id);
                    }}
                  >
                    {review.flagged ? "フラグ解除" : "フラグ"}
                  </Button>
                </div>
              </div>
            ))}
            {filteredReviews.length === 0 && (
              <div className="text-center py-8 text-gray-500 text-sm">
                {activeFilter === "all" && "レビューはまだありません"}
                {activeFilter === "flagged" && "フラグ付きレビューはありません"}
                {activeFilter === "no-reply" && "未返信のレビューはありません"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">レビュー詳細</CardTitle>
            <CardDescription className="text-sm">
              選択されたレビューの詳細と返信を管理します
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedReview ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium mb-1">レビュー</h3>
                  <div className="bg-gray-50 p-4 rounded-md border">
                    <div className="flex justify-between mb-2">
                      <Badge variant="outline">{selectedReview.rating}</Badge>
                      <span className="text-xs text-gray-500">
                        {selectedReview.timestamp}
                      </span>
                    </div>
                    <p className="text-sm mb-4">{selectedReview.reviewText}</p>
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-600">
                        {selectedReview.customerName}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 sm:h-8 text-xs sm:text-sm"
                        onClick={() =>
                          copyToClipboard(selectedReview.reviewText)
                        }
                      >
                        コピー
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="text-sm font-medium">返信</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 sm:h-8 text-xs sm:text-sm"
                      onClick={generateAIReply}
                      disabled={isGenerating}
                    >
                      {isGenerating ? (
                        <div className="w-4 h-4 border-2 border-gray-300 border-t-brand-600 rounded-full animate-spin" />
                      ) : (
                        "AI返信を生成"
                      )}
                    </Button>
                  </div>
                  <Textarea
                    placeholder="返信を入力または生成..."
                    className="min-h-[120px] mb-2"
                    value={editedReply}
                    onChange={(e) => setEditedReply(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 sm:h-9 text-xs sm:text-sm"
                      onClick={() => copyToClipboard(editedReply)}
                    >
                      コピー
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="h-8 sm:h-9 text-xs sm:text-sm bg-brand-600 hover:bg-brand-700"
                      onClick={handleSaveReply}
                    >
                      返信を保存
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-gray-500 text-sm">
                <p className="mb-2">レビューを選択してください</p>
                <p className="text-xs">
                  左側のリストからレビューを選択すると、詳細が表示されます
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReviewManagement;
