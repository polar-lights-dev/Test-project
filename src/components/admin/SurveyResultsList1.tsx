import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { SurveyEntry } from "@/types/review";
import { Eye } from "lucide-react";

const SurveyResultsList = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [surveyResults, setSurveyResults] = useState<SurveyEntry[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<SurveyEntry | null>(
    null
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [surveyQuestions, setSurveyQuestions] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    // Load survey questions
    const loadSurveyQuestions = () => {
      const saved = localStorage.getItem("surveyQuestions");
      if (saved) {
        try {
          setSurveyQuestions(JSON.parse(saved));
        } catch (error) {
          console.error("Error loading survey questions:", error);
        }
      }
    };

    // Load survey results from reviews
    const loadSurveyResults = () => {
      const storedReviews = localStorage.getItem("managementReviews");
      if (storedReviews) {
        try {
          const reviews = JSON.parse(storedReviews);
          const surveyEntries = reviews.map((review: any) => ({
            id: review.id,
            timestamp: review.timestamp,
            hasReview: true,
            ...review.surveyData,
          }));
          setSurveyResults(surveyEntries);
        } catch (error) {
          console.error("Error loading survey results:", error);
        }
      }
    };

    loadSurveyQuestions();
    loadSurveyResults();

    // Listen for storage changes
    const handleStorageChange = () => {
      loadSurveyResults();
    };

    window.addEventListener("storage", handleStorageChange);
    const interval = setInterval(loadSurveyResults, 2000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const filteredResults = surveyResults.filter((result) => {
    const searchLower = searchTerm.toLowerCase();

    // Search through all survey data
    const matchesSearch = Object.entries(result).some(([key, value]) => {
      if (key === "id" || key === "timestamp" || key === "hasReview")
        return false;

      if (Array.isArray(value)) {
        return value.some(
          (item) =>
            typeof item === "string" && item.toLowerCase().includes(searchLower)
        );
      }

      return (
        typeof value === "string" && value.toLowerCase().includes(searchLower)
      );
    });

    return matchesSearch;
  });

  const handleViewDetails = (survey: SurveyEntry) => {
    setSelectedSurvey(survey);
    setIsDialogOpen(true);
  };

  const handleCSVExport = () => {
    try {
      // Create CSV headers
      const headers = ["日時", "来店回数", "注文メニュー", "評価", "コメント"];

      // Create CSV data
      const csvData = [
        headers.join(","),
        ...filteredResults.map((result) =>
          [
            result.timestamp,
            result.question_0 || "",
            Array.isArray(result.question_1)
              ? result.question_1.join("; ")
              : result.question_1 || "",
            result.question_4 || "",
            result.question_5 || "",
          ]
            .map((field) => `"${String(field).replace(/"/g, '""')}"`)
            .join(",")
        ),
      ].join("\n");

      // Create and download CSV file
      const blob = new Blob(["\ufeff" + csvData], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute(
        "download",
        `survey-results-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSVエクスポート完了",
        description: "アンケート結果がダウンロードされました",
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

  const renderSurveyValue = (value: any) => {
    if (Array.isArray(value)) {
      return value.join(", ");
    }
    return value || "-";
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            アンケート回答一覧
          </CardTitle>
          <CardDescription className="text-sm">
            お客様から送信されたすべてのアンケート回答を表示します
          </CardDescription>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 pt-2">
            <Input
              placeholder="回答を検索..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:max-w-xs"
            />
            <Badge className="bg-brand-600 w-fit">
              合計: {filteredResults.length}件
            </Badge>
            <Button
              variant="outline"
              onClick={handleCSVExport}
              className="sm:ml-auto text-xs sm:text-sm"
            >
              CSVエクスポート
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-auto">
            <div className="min-w-[600px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px] text-xs sm:text-sm">
                      日時
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm">
                      来店回数
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm">
                      注文メニュー
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm">評価</TableHead>
                    <TableHead className="w-[200px] text-xs sm:text-sm">
                      コメント
                    </TableHead>
                    <TableHead className="w-[100px] text-xs sm:text-sm">
                      レビュー
                    </TableHead>
                    <TableHead className="w-[100px] text-xs sm:text-sm">
                      アクション
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResults.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center py-6 text-sm"
                      >
                        アンケート回答はまだありません
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredResults.map((result) => (
                      <TableRow key={result.id} className="text-xs sm:text-sm">
                        <TableCell className="font-mono text-xs">
                          {result.timestamp}
                        </TableCell>
                        <TableCell>{result.question_0 || "-"}</TableCell>
                        <TableCell>
                          {renderSurveyValue(result.question_1)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="bg-gray-50 text-gray-700"
                          >
                            {result.question_4 || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {renderSurveyValue(result.question_5)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={result.hasReview ? "secondary" : "outline"}
                          >
                            {result.hasReview ? "あり" : "なし"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-xs"
                            onClick={() => handleViewDetails(result)}
                          >
                            <Eye className="w-3 h-3 mr-1" /> 詳細
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>アンケート回答詳細</DialogTitle>
            <DialogDescription>
              {selectedSurvey?.timestamp} の回答内容
            </DialogDescription>
          </DialogHeader>

          {selectedSurvey && (
            <div className="space-y-4">
              {surveyQuestions.map((question, index) => {
                const questionKey = `question_${index}`;
                const value = selectedSurvey[questionKey];
                return (
                  <div key={index} className="border rounded-lg p-4">
                    <h4 className="font-medium text-sm text-gray-700 mb-2">
                      質問 {index + 1}: {question.label}
                    </h4>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-sm">{renderSurveyValue(value)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SurveyResultsList;
