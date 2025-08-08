import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import SurveyResultsList from "@/components/admin/SurveyResultsList";
import ReviewManagement from "@/components/admin/ReviewManagement";
import SurveySettings from "@/components/admin/SurveySettings";
import PaymentStatusCheck from "@/components/PaymentStatusCheck";
import ReviewReplyGenerator from "@/components/admin/ReviewReplyGenerator";
import { defaultSurveyQuestions } from "@/lib/surveyQuestionsPrompt";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import StoreSurveySettings from "@/components/store/StoreSurveySettings";
import SurveyLinkGenerator from "@/components/store/SurveyLinkGenerator";
import SurveyQuestionsTest from "@/components/store/SurveyQuestionsTest";
import StorePromptSettings from "@/components/store/StorePromptSettings";

interface StoreData {
  id: string;
  name: string;
  email: string;
}

const StoreDashboard = () => {
  const [activeTab, setActiveTab] = useState("survey-results");
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/store/login");
        toast({
          title: "アクセスが拒否されました",
          description: "ログインしてください",
          variant: "destructive",
        });
        return;
      }

      try {
        // Get store data from Firestore using email
        const storesRef = collection(db, "stores");
        const q = query(storesRef, where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const storeDoc = querySnapshot.docs[0];
          const data = {
            id: storeDoc.id,
            ...storeDoc.data()
          } as StoreData;
          
          setStoreData(data);
        } else {
          toast({
            title: "エラー",
            description: "店舗情報が見つかりません",
            variant: "destructive",
          });
          await auth.signOut();
          navigate("/store/login");
        }
      } catch (error) {
        console.error("Error loading store data:", error);
        toast({
          title: "エラー",
          description: "データの読み込みに失敗しました",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [navigate, toast]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate("/store/login");
      toast({
        title: "ログアウトしました",
        description: "またのご利用をお待ちしております",
      });
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "エラー",
        description: "ログアウトに失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleCSVExport = () => {
    try {
      // Get store-specific data
      const storeKey = `managementReviews_${storeData.id}`;
      const surveyResults = JSON.parse(
        localStorage.getItem(storeKey) || "[]"
      );

      if (surveyResults.length === 0) {
        toast({
          title: "エクスポートデータなし",
          description: "この店舗にはエクスポートするデータがありません",
          variant: "destructive",
        });
        return;
      }

      // Load survey questions for comprehensive headers
      const loadSurveyQuestions = () => {
        const savedQuestions = localStorage.getItem("surveyQuestions");
        return savedQuestions ? JSON.parse(savedQuestions) : defaultSurveyQuestions;
      };

      const surveyQuestions = loadSurveyQuestions();

      // Create comprehensive headers including all survey questions
      const headers = [
        "日時",
        "店舗ID",
        ...surveyQuestions.map((q, index) => `質問${index + 1}: ${q.label}`),
        "レビューテキスト",
        "返信",
        "評価",
        "フラグ"
      ];

      const csvData = [
        headers.join(","),
        ...surveyResults.map((result: any) => {
          const row = [
            result.timestamp,
            storeData.id,
            ...surveyQuestions.map((_, index) => {
              const questionKey = `question_${index}`;
              const value = result.surveyData?.[questionKey];
              if (Array.isArray(value)) {
                return value.join("; ");
              }
              return value || "";
            }),
            result.reviewText || "",
            result.replyText || "",
            result.rating || "",
            result.flagged ? "あり" : "なし"
          ];
          
          return row
            .map((field) => `"${String(field).replace(/"/g, '""')}"`)
            .join(",");
        }),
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
        `store-${storeData.id}-data-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSVエクスポート完了",
        description: `店舗${storeData.id}のデータがエクスポートされました`,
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-pattern">
        <Card className="w-full max-w-md p-6 text-center">
          <p className="text-gray-600">読み込み中...</p>
        </Card>
      </div>
    );
  }

  return (
    <PaymentStatusCheck>
      <div className="min-h-screen flex flex-col bg-gradient-pattern">
        <header className="w-full border-b bg-gradient-to-r from-[#315c24] to-brand-600 shadow-md">
          <div className="container h-16 sm:h-20 flex items-center justify-between px-3 sm:px-4">
            <div className="flex items-center">
              <span className="text-white font-semibold text-lg">
                店舗管理画面 - {storeData?.name}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs sm:text-sm bg-white/10 text-white border-white/30 hover:bg-white/20 transition-all duration-300 ease-in-out"
              onClick={handleLogout}
            >
              ログアウト
            </Button>
          </div>
        </header>

        <main className="flex-1 container max-w-6xl py-6 px-3 sm:py-8 sm:px-4 md:py-12">
          <div className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-gray-100 animate-fade-in">
            <div className="mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-brand-700">
                店舗管理画面 - {storeData?.name}
              </h1>
              <p className="text-gray-500 max-w-2xl text-sm sm:text-base">
                {storeData?.name}店のアンケート回答やレビューを管理し、設定を変更できます。
              </p>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="flex justify-start items-center gap-1 mb-6 sm:mb-8 bg-white/80 backdrop-blur-sm border border-gray-200 p-1 rounded-lg shadow-sm overflow-x-auto">
                <TabsTrigger
                  value="survey-results"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  アンケート結果
                </TabsTrigger>
                <TabsTrigger
                  value="reviews"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  レビュー管理
                </TabsTrigger>
                <TabsTrigger
                  value="reply-generator"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  返信生成
                </TabsTrigger>
                <TabsTrigger
                  value="survey-settings"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  アンケート設定
                </TabsTrigger>
                <TabsTrigger
                  value="survey-link"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  アンケートリンク
                </TabsTrigger>
                <TabsTrigger
                  value="survey-questions-test"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  アンケートテスト
                </TabsTrigger>
                <TabsTrigger
                  value="prompt-settings"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  プロンプト設定
                </TabsTrigger>
              </TabsList>

              <TabsContent value="survey-results" className="animate-fade-in">
                <SurveyResultsList />
              </TabsContent>

              <TabsContent value="reviews" className="animate-fade-in">
                <ReviewManagement />
              </TabsContent>

              <TabsContent value="reply-generator" className="animate-fade-in">
                <ReviewReplyGenerator />
              </TabsContent>

              <TabsContent value="survey-settings" className="animate-fade-in">
                <StoreSurveySettings />
              </TabsContent>

              <TabsContent value="survey-link" className="animate-fade-in">
                <SurveyLinkGenerator 
                  storeId={storeData?.id || ""} 
                  storeName={storeData?.name || ""} 
                />
              </TabsContent>

              <TabsContent value="survey-questions-test" className="animate-fade-in">
                <SurveyQuestionsTest />
              </TabsContent>

              <TabsContent value="prompt-settings" className="animate-fade-in">
                <StorePromptSettings storeId={storeData?.id} />
              </TabsContent>
            </Tabs>

            <div className="mt-8 flex justify-between items-center">
              <div className="text-sm text-gray-500">
                現在の店舗: <span className="font-semibold">{storeData?.name}</span>
              </div>
              <Button
                variant="outline"
                onClick={handleCSVExport}
                className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-sm font-medium rounded-md text-gray-700 shadow-sm transition-colors"
              >
                {storeData?.name}店データCSVエクスポート
              </Button>
            </div>
          </div>
        </main>

        <footer className="py-4 text-center text-xs text-white/80 bg-gradient-to-r from-brand-700 to-brand-600">
          <div className="container">
            © {new Date().getFullYear()} 口コミ無双. All rights reserved.
          </div>
        </footer>
      </div>
    </PaymentStatusCheck>
  );
};

export default StoreDashboard;