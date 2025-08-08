import { useState, useEffect } from "react";
import { SwitchTransition, CSSTransition } from "react-transition-group";
import { useParams } from "react-router-dom";
import DynamicSurveyForm from "@/components/DynamicSurveyForm";
import ReviewResult from "@/components/ReviewResult";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  SurveyData,
  SurveyQuestion,
  ReviewResult as ReviewResultType,
} from "@/types/review";
import Header from "@/components/Header";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { getStoreQuestions, getDefaultQuestions } from "@/lib/surveyQuestions";
import { defaultSurveyQuestions } from "@/lib/surveyQuestionsPrompt";
import { getStorePrompts, StorePrompts } from "@/lib/utils";
import { generateComment } from "@/lib/commentGenerator";

const SurveyPage = () => {
  const { storeId } = useParams<{ storeId: string }>();
  const [currentStep, setCurrentStep] = useState<"survey" | "result">("survey");
  const [surveyData, setSurveyData] = useState<SurveyData | null>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResultType>({
    reviewText: "",
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [storeInfo, setStoreInfo] = useState<any>(null);
  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestion[]>(defaultSurveyQuestions);
  const [storePrompts, setStorePrompts] = useState<StorePrompts>({});
  const { toast } = useToast();

  // Load store info and survey questions from Firestore
  useEffect(() => {
    const loadStoreData = async () => {
      if (!storeId) {
        // If no store ID in URL, use default questions
        setSurveyQuestions(defaultSurveyQuestions);
        return;
      }

      try {
        // Get store data using store ID
        const storeDoc = await getDoc(doc(db, "stores", storeId));
        
        if (storeDoc.exists()) {
          const storeData = storeDoc.data();
          setStoreInfo({
            id: storeDoc.id,
            ...storeData
          });

          // Get store's survey questions using the new system
          const questions = await getStoreQuestions(storeId);
          setSurveyQuestions(questions.questions);

          // Get store's custom prompts
          const prompts = await getStorePrompts(storeId);
          setStorePrompts(prompts);
        } else {
          // If store doesn't exist, use default questions
          setSurveyQuestions(defaultSurveyQuestions);
          toast({
            title: "店舗が見つかりません",
            description: "デフォルトの質問を表示します。",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error loading store data:", error);
        // If there's an error, fall back to default questions
        setSurveyQuestions(defaultSurveyQuestions);
        toast({
          title: "エラー",
          description: "データの読み込みに失敗しました。デフォルトの質問を表示します。",
          variant: "destructive",
        });
      }
    };

    loadStoreData();
  }, [storeId, toast]);

  const handleSurveySubmit = async (data: SurveyData) => {
    setIsLoading(true);
    setSurveyData(data);
  
    try {
      const result = await generateComment({
        formData: data,
        type: "user",
        storePrompts: storePrompts,
        storeId: storeId,
      });
      
      setReviewResult({ reviewText: result.result });
      setCurrentStep("result");
    } catch (error: any) {
      console.error("生成エラー:", error);
      toast({
        title: "エラーが発生しました",
        description: error.message || "コメントの生成中に問題が発生しました",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const storeReviewInManagement = (
    surveyData: SurveyData,
    review: ReviewResultType
  ) => {
    // Get the store ID from storeInfo
    const storeId = storeInfo?.id;
    if (!storeId) {
      console.error("Store ID not found");
      return;
    }

    const storeKey = `managementReviews_${storeId}`;
    const existingReviews = JSON.parse(
      localStorage.getItem(storeKey) || "[]"
    );

    const newReview = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString("ja-JP"),
      reviewText: review.reviewText,
      replyText: review.replyText || "",
      rating: review.rating || "満足",
      customerName: "匿名",
      flagged: false,
      surveyData: surveyData,
      storeId: storeId,
    };

    const updatedReviews = [newReview, ...existingReviews];
    localStorage.setItem(storeKey, JSON.stringify(updatedReviews));
  };

  const handleRestart = () => {
    setCurrentStep("survey");
    setSurveyData(null);
    setReviewResult({ reviewText: "" });
  };

  const handlePostToGoogle = () => {
    const url = storeInfo?.googleMapsUrl || "https://www.google.com/maps";
    window.open(url, "_blank");
    toast({
      title: "Googleマップを開きます",
      description: "新しいタブでGoogleマップが開きます",
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-pattern">
      <Header />

      <main className="flex-1 container max-w-4xl py-6 px-3 sm:py-8 sm:px-4 md:py-12">
        <SwitchTransition mode="out-in">
          <CSSTransition
            key={currentStep}
            timeout={400}
            classNames="tab"
            unmountOnExit
          >
            <div className="transform-gpu">
              {currentStep === "survey" && (
                <div className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-gray-100 animate-fade-in">
                  <div className="mb-6 sm:mb-8 text-center">
                    {storeInfo?.name && (
                      <div className="mb-4">
                        <span className="inline-block bg-brand-100 text-brand-700 px-4 py-2 rounded-full text-sm font-medium">
                          {storeInfo.name}
                        </span>
                      </div>
                    )}
                    <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-brand-700">
                      お客様の声をお聞かせください
                    </h1>
                    <p className="text-gray-500 max-w-lg mx-auto text-[10px] sm:text-base">
                      あなたの貴重なご意見をもとに、魅力的なレビューを自動生成します
                    </p>
                  </div>
                  <DynamicSurveyForm
                    questions={surveyQuestions}
                    onSubmit={handleSurveySubmit}
                    isLoading={isLoading}
                  />
                </div>
              )}

              {currentStep === "result" && (
                <div className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-gray-100 animate-fade-in">
                  <div className="mb-6 sm:mb-8 text-center">
                    {storeInfo?.name && (
                      <div className="mb-4">
                        <span className="inline-block bg-brand-100 text-brand-700 px-4 py-2 rounded-full text-sm font-medium">
                          {storeInfo.name}
                        </span>
                      </div>
                    )}
                    <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-brand-700">
                      ご回答ありがとうございました！
                    </h1>
                    <p className="text-gray-500 max-w-md mx-auto text-sm sm:text-base">
                      ご回答いただきありがとうございました！こちらがあなたのレビューです
                    </p>
                  </div>

                  <ReviewResult
                    reviewText={reviewResult.reviewText}
                    replyText={reviewResult.replyText}
                    rating={reviewResult.rating}
                    surveyData={surveyData}
                    surveyQuestions={surveyQuestions}
                    storeReview={storeReviewInManagement}
                  />

                  <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
                    <Button
                      variant="outline"
                      className="border-gray-200 hover:bg-gray-50"
                      onClick={handleRestart}
                    >
                      最初からやり直す
                    </Button>
                    <Button
                      className="bg-brand-600 hover:bg-brand-700"
                      onClick={handlePostToGoogle}
                    >
                      このレビューをGoogleに投稿する
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CSSTransition>
        </SwitchTransition>
      </main>

      <footer className="py-4 text-center text-xs text-white/80 bg-gradient-to-r from-brand-700 to-brand-600">
        <div className="container">
          © {new Date().getFullYear()} 口コミ無双. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default SurveyPage;