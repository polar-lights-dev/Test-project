import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, Copy } from "lucide-react";

interface ReviewResultProps {
  reviewText: string;
  replyText?: string;
  rating?: string;
}

const ReviewResult = ({ reviewText, replyText, rating }: ReviewResultProps) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(reviewText);
    setCopied(true);
    toast({
      title: "コピーしました",
      description: "レビューテキストがクリップボードにコピーされました",
    });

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
    window.open("https://www.google.com/maps", "_blank");
    toast({
      title: "Googleマップを開きます",
      description: "新しいタブでGoogleマップが開きます",
    });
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
        <div className="p-3 sm:p-5 bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-100 text-gray-700 min-h-[120px] relative shadow-inner mb-3 sm:mb-4">
          <span className="absolute -top-2 -left-1 text-gray-200 text-3xl sm:text-4xl opacity-50">
            "
          </span>
          <div className="relative z-10 pl-2 sm:pl-3 italic text-sm sm:text-base">
            {reviewText}
          </div>
          <span className="absolute -bottom-7 -right-1 text-gray-200 text-3xl sm:text-4xl opacity-50">
            "
          </span>
        </div>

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
          >
            <ArrowRight className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Googleマップに投稿
          </Button>
        </div>
      </Card>

      {/* {replyText && (
        <Card className="p-4 sm:p-6 border border-gray-200 shadow-lg rounded-xl overflow-hidden bg-white">
          <div className="flex items-center mb-3 sm:mb-4">
            <div className="bg-gray-100 p-1 sm:p-1.5 rounded-full mr-2 sm:mr-2.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                />
              </svg>
            </div>
            <h2 className="font-semibold text-base sm:text-lg text-gray-700">
              店舗からの返信
            </h2>
          </div>
          <div className="p-3 sm:p-5 bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-100 text-gray-700 min-h-[120px] shadow-inner mb-3 sm:mb-4 text-sm sm:text-base">
            {replyText}
          </div>

          <div className="flex justify-end mt-4 sm:mt-6">
            <Button
              variant="outline"
              className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium transition-all text-xs sm:text-sm"
              onClick={handleCopyReply}
            >
              <Copy className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {copiedReply ? "コピーしました" : "返信をコピー"}
            </Button>
          </div>
        </Card>
      )} */}
    </div>
  );
};

export default ReviewResult;
