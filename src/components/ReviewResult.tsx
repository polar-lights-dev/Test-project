import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, Copy, ChevronDown, ChevronUp } from "lucide-react";
import SurveyAnswersDisplay from "./SurveyAnswersDisplay";
import {
  SurveyQuestion,
  SurveyData,
  ReviewResult as ReviewResultType,
} from "@/types/review";
import { Textarea } from "@/components/ui/textarea";

interface ReviewResultProps {
  reviewText: string;
  replyText?: string;
  rating?: string;
  surveyData?: SurveyData;
  surveyQuestions?: SurveyQuestion[];
  storeReview?: (surveyData: SurveyData, review: ReviewResultType) => void;
}

const ReviewResult = ({
  reviewText,
  replyText,
  rating,
  surveyData,
  surveyQuestions,
  storeReview,
}: ReviewResultProps) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [review, setReview] = useState(reviewText);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(review);
    setCopied(true);
    
    // Automatically send review to management system when copying
    if (storeReview && surveyData) {
      storeReview(surveyData, {
        reviewText: review,
        replyText,
        rating,
      });
      
      toast({
        title: "コピー＆送信完了",
        description: "レビューをクリップボードにコピーし、口コミ無双に送信しました",
      });
    } else {
      toast({
        title: "コピーしました",
        description: "レビューテキストがクリップボードにコピーされました",
      });
    }

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleCopyReply = () => {
    if (replyText) {
      navigator.clipboard.writeText(replyText);
      setCopiedReply(true);
      toast({
        title: "コピーしました",
        description: "返信テキストがクリップボードにコピーされました",
      });

      setTimeout(() => {
        setCopiedReply(false);
      }, 2000);
    }
  };

  const handleGoogleMaps = () => {
    setIsSubmitting(true);

    setTimeout(() => {
      // Open Google Maps for posting the review
      window.open("https://www.google.com/maps", "_blank");
      
      toast({
        title: "Googleマップを開きました",
        description: "新しいタブでGoogleマップが開きます。レビューを投稿してください。",
      });

      setIsSubmitting(false);
      setSubmitted(true);
    }, 1200);
  };

  if (!reviewText) {
    return (
      <div className="text-center py-12 sm:py-20 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-gray-400 mb-3 sm:mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="font-medium text-sm sm:text-base">
          まだレビューが生成されていません。
        </p>
        <p className="text-xs sm:text-sm mt-1 sm:mt-2">
          アンケートに回答してレビューを生成してください。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <Card className="p-4 sm:p-6 border border-gray-200 shadow-lg rounded-xl overflow-hidden bg-white">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="font-semibold text-base sm:text-lg text-brand-700 flex items-center">
            <span className="bg-brand-100 text-brand-700 p-1 rounded-full mr-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 sm:h-5 sm:w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </span>
            生成されたレビュー
          </h2>
          {rating && (
            <div className="bg-brand-50 text-brand-700 text-xs font-medium px-2 py-1 rounded-full">
              {typeof rating === "number" ? "★".repeat(rating) : rating}
            </div>
          )}
        </div>
        <Textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder="ここにレビューコメントを入力..."
          className="min-h-[120px] p-3 sm:p-5 rounded-lg border border-gray-200 shadow-inner text-sm sm:text-base transition-opacity duration-300"
          rows={7}
          disabled={submitted}
        />

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-6 sm:mt-8">
          <Button
            variant="secondary"
            className="flex-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium transition-all text-xs sm:text-sm"
            onClick={handleCopy}
          >
            <Copy className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            {copied ? "コピーしました" : "レビューをコピー"}
          </Button>

          <Button
            variant="default"
            className="flex-1 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white font-medium transition-all shadow-md hover:shadow-lg text-xs sm:text-sm"
            onClick={handleGoogleMaps}
            disabled={isSubmitting || submitted}
          >
            {isSubmitting ? (
              <svg
                className="animate-spin h-4 w-4 mr-2 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                ></path>
              </svg>
            ) : (
              <ArrowRight className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            )}
            {isSubmitting ? "送信中..." : "レビューを送信する"}
          </Button>
        </div>
      </Card>

      {/* Survey Answers Section */}
      {surveyData && surveyQuestions && (
        <Card className="p-4 sm:p-6 border border-gray-200 shadow-lg rounded-xl overflow-hidden bg-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-base sm:text-lg text-brand-700 flex items-center">
              <span className="bg-brand-100 text-brand-700 p-1 rounded-full mr-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 sm:h-5 sm:w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </span>
              あなたの回答
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAnswers(!showAnswers)}
              className="text-xs"
            >
              {showAnswers ? (
                <>
                  <ChevronUp className="mr-1 h-3 w-3" />
                  非表示
                </>
              ) : (
                <>
                  <ChevronDown className="mr-1 h-3 w-3" />
                  表示
                </>
              )}
            </Button>
          </div>

          {showAnswers && (
            <SurveyAnswersDisplay
              questions={surveyQuestions}
              answers={surveyData}
              className="mt-4"
            />
          )}
        </Card>
      )}
    </div>
  );
};

export default ReviewResult;
