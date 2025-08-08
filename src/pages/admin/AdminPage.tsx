import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import SurveyResultsList from "@/components/admin/SurveyResultsList";
import ReviewManagement from "@/components/admin/ReviewManagement";
import SurveySettings from "@/components/admin/SurveySettings";
import PaymentStatusCheck from "@/components/PaymentStatusCheck";
import UserManagement from "@/components/admin/UserManagement";
import ReviewReplyGenerator from "@/components/admin/ReviewReplyGenerator";
import GlobalPromptManagement from "@/components/admin/GlobalPromptManagement";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState("survey-results");
  const navigate = useNavigate();
  const { toast } = useToast();

  // Check if user is logged in using Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate("/admin");
        toast({
          title: "アクセスが拒否されました",
          description: "ログインしてください",
          variant: "destructive",
        });
      }
    });

    return () => unsubscribe();
  }, [navigate, toast]);

  const handleMainCSVExport = () => {
    try {
      // Get both survey results and reviews
      const surveyResults = JSON.parse(
        localStorage.getItem("managementReviews") || "[]"
      );
      const reviews = JSON.parse(
        localStorage.getItem("managementReviews") || "[]"
      );

      // Create comprehensive CSV
      const headers = [
        "タイプ",
        "日時",
        "来店回数",
        "注文メニュー",
        "評価",
        "コメント",
        "レビューテキスト",
        "返信",
        "フラグ",
      ];

      const csvData = [
        headers.join(","),
        // Add survey data
        ...surveyResults.map((result: any) =>
          [
            "アンケート",
            result.timestamp,
            result.surveyData?.question_0 || "",
            Array.isArray(result.surveyData?.question_1)
              ? result.surveyData.question_1.join("; ")
              : result.surveyData?.question_1 || "",
            result.surveyData?.question_4 || "",
            result.surveyData?.question_5 || "",
            result.reviewText || "",
            result.replyText || "",
            result.flagged ? "あり" : "なし",
          ]
            .map((field) => `"${String(field).replace(/"/g, '""')}"`)
            .join(",")
        ),
      ].join("\n");

      // Create and download file
      const blob = new Blob(["\ufeff" + csvData], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute(
        "download",
        `all-data-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSVエクスポート完了",
        description: "すべてのデータがエクスポートされました",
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
    <PaymentStatusCheck>
      <div className="min-h-screen flex flex-col bg-gradient-pattern">
        <Header />

        <main className="flex-1 container max-w-6xl py-6 px-3 sm:py-8 sm:px-4 md:py-12">
          <div className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-gray-100 animate-fade-in">
            <div className="mb-6 sm:mb-8 flex justify-between items-start">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-brand-700">
                  管理画面
                </h1>
                <p className="text-gray-500 max-w-2xl text-sm sm:text-base">
                  顧客のアンケート回答やレビューを管理し、設定を変更できます。
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => navigate("/admin/super")}
                className="text-xs bg-yellow-50 border-yellow-300 text-yellow-700 hover:bg-yellow-100"
              >
                総合管理画面へ
              </Button>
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
                  value="user-management"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  ユーザー管理
                </TabsTrigger>
                <TabsTrigger
                  value="survey-settings"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  アンケート設定
                </TabsTrigger>
                <TabsTrigger
                  value="prompt-management"
                  className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
                >
                  プロンプト管理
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

              <TabsContent value="user-management" className="animate-fade-in">
                <UserManagement />
              </TabsContent>

              <TabsContent value="survey-settings" className="animate-fade-in">
                <SurveySettings />
              </TabsContent>

              <TabsContent value="prompt-management" className="animate-fade-in">
                <GlobalPromptManagement />
              </TabsContent>
            </Tabs>

            <div className="mt-8 flex justify-end">
              <Button
                variant="outline"
                onClick={handleMainCSVExport}
                className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-sm font-medium rounded-md text-gray-700 shadow-sm transition-colors"
              >
                全データCSVエクスポート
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

export default AdminPage;
