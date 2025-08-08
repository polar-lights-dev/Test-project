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
import { SurveyEntry, SurveyQuestion, SurveyData } from "@/types/review";
import { Eye } from "lucide-react";
import SurveyAnswersDisplay from "../SurveyAnswersDisplay";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";

const SurveyResultsList = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [surveyResults, setSurveyResults] = useState<SurveyEntry[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<SurveyEntry | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const loadStoreData = async () => {
      const user = auth.currentUser;
      if (!user?.email) return;

      try {
        // Get store data using email
        const storesRef = collection(db, "stores");
        const q = query(storesRef, where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const storeDoc = querySnapshot.docs[0];
          const storeData = storeDoc.data();
          
          // Set survey questions
          setSurveyQuestions(storeData.surveyQuestions || []);

          // Get store's survey results
          const surveysRef = collection(db, "surveys");
          let surveysSnapshot;
          
          // Use simple query to avoid index issues
          const simpleQuery = query(
            surveysRef,
            where("storeId", "==", storeDoc.id)
          );
          surveysSnapshot = await getDocs(simpleQuery);
          
          const storeSurveys = surveysSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().createdAt?.toDate().toLocaleString()
          })) as SurveyEntry[];

          // Sort by createdAt in descending order (newest first)
          const sortedSurveys = storeSurveys.sort((a, b) => {
            const dateA = (a.createdAt as any)?.toDate?.() || new Date(a.createdAt as any || 0);
            const dateB = (b.createdAt as any)?.toDate?.() || new Date(b.createdAt as any || 0);
            return dateB.getTime() - dateA.getTime();
          });

          setSurveyResults(sortedSurveys);
        }
      } catch (error: any) {
        console.error("Error loading store data:", error);
        
        // Check if it's an index error
        if (error.code === 'failed-precondition' && error.message.includes('index')) {
          toast({
            title: "インデックス準備中",
            description: "データベースの準備中です。しばらく待ってから再試行してください。",
            variant: "destructive",
          });
        } else {
          toast({
            title: "エラー",
            description: "データの読み込みに失敗しました",
            variant: "destructive",
          });
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadStoreData();
  }, [toast]);

  const filteredResults = surveyResults.filter((result) => {
    const searchLower = searchTerm.toLowerCase();

    // Search through all survey data
    const matchesSearch = Object.entries(result).some(([key, value]) => {
      if (key === "id" || key === "timestamp" || key === "storeId") return false;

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
      if (surveyResults.length === 0) {
        toast({
          title: "エクスポートデータなし",
          description: "エクスポートするデータがありません",
          variant: "destructive",
        });
        return;
      }

      // Create headers
      const headers = [
        "日時",
        ...surveyQuestions.map((q, index) => `質問${index + 1}: ${q}`),
        "レビュー",
        "評価"
      ];

      const csvData = [
        headers.join(","),
        ...surveyResults.map((result) => {
          const row = [
            result.timestamp,
            ...surveyQuestions.map((_, index) => {
              const questionKey = `question_${index}`;
              const value = result[questionKey];
              if (Array.isArray(value)) {
                return value.join("; ");
              }
              return value || "";
            }),
            result.reviewText || "",
            result.rating || ""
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
        `survey-results-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "CSVエクスポート完了",
        description: "データがエクスポートされました",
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
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-gray-600">読み込み中...</p>
      </div>
    );
  }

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
                    {surveyQuestions.map((_, index) => (
                      <TableHead key={index} className="text-xs sm:text-sm">
                        質問 {index + 1}
                      </TableHead>
                    ))}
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
                        colSpan={surveyQuestions.length + 3}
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
                        {surveyQuestions.map((_, index) => (
                          <TableCell key={index}>
                            {result[`question_${index}`] || "-"}
                          </TableCell>
                        ))}
                        <TableCell>
                          <Badge
                            variant={result.reviewText ? "secondary" : "outline"}
                          >
                            {result.reviewText ? "あり" : "なし"}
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
            <SurveyAnswersDisplay
              questions={surveyQuestions}
              answers={
                Object.fromEntries(
                  Object.entries(selectedSurvey).filter(
                    ([key, value]) =>
                      typeof value === "string" || Array.isArray(value)
                  )
                ) as Record<string, string | string[]>
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SurveyResultsList;