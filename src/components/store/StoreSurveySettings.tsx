import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc } from "firebase/firestore";
import {
  getDefaultQuestions,
  getStoreQuestions,
  updateStoreQuestions,
  SurveyQuestion,
  SurveyQuestions,
} from "@/lib/surveyQuestions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2 } from "lucide-react";

const StoreSurveySettings = () => {
  const [storeId, setStoreId] = useState<string | null>(null);
  const [storeQuestions, setStoreQuestions] = useState<SurveyQuestions | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const loadStoreData = async () => {
      setIsLoading(true);
      const user = auth.currentUser;
      if (!user?.email) {
        setIsLoading(false);
        return;
      }

      try {
        const storesRef = collection(db, "stores");
        const q = query(storesRef, where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const storeDoc = querySnapshot.docs[0];
          setStoreId(storeDoc.id);
          const questions = await getStoreQuestions(storeDoc.id);
          setStoreQuestions(questions);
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
    };

    loadStoreData();
  }, [toast]);

  const handleLoadDefaultQuestions = () => {
    const defaultQuestions = getDefaultQuestions();
    setStoreQuestions(defaultQuestions);
    toast({
      title: "テンプレート読み込み",
      description: "デフォルトのアンケート質問を読み込みました。",
    });
  };

  const handleQuestionChange = (index: number, value: string) => {
    if (!storeQuestions) return;
    const newQuestions = [...storeQuestions.questions];
    newQuestions[index].label = value;
    setStoreQuestions({ questions: newQuestions });
  };

  const handleQuestionTypeChange = (index: number, type: "text" | "radio" | "checkbox") => {
    if (!storeQuestions) return;
    const newQuestions = [...storeQuestions.questions];
    newQuestions[index].type = type;
    if (type === 'text') {
      delete newQuestions[index].options;
    } else {
      newQuestions[index].options = newQuestions[index].options || [''];
    }
    setStoreQuestions({ questions: newQuestions });
  };

  const handleAddQuestion = () => {
    if (!storeQuestions) return;
    const newQuestion: SurveyQuestion = {
      id: `q${Date.now()}`,
      type: "text",
      label: "",
    };
    setStoreQuestions({
      questions: [...storeQuestions.questions, newQuestion],
    });
  };

  const handleRemoveQuestion = (index: number) => {
    if (!storeQuestions) return;
    const newQuestions = storeQuestions.questions.filter((_, i) => i !== index);
    setStoreQuestions({ questions: newQuestions });
  };

  const handleOptionChange = (qIndex: number, oIndex: number, value: string) => {
    if (!storeQuestions) return;
    const newQuestions = [...storeQuestions.questions];
    if (newQuestions[qIndex].options) {
      newQuestions[qIndex].options![oIndex] = value;
      setStoreQuestions({ questions: newQuestions });
    }
  };

  const handleAddOption = (qIndex: number) => {
    if (!storeQuestions) return;
    const newQuestions = [...storeQuestions.questions];
    if (newQuestions[qIndex].options) {
      newQuestions[qIndex].options!.push('');
    } else {
      newQuestions[qIndex].options = [''];
    }
    setStoreQuestions({ questions: newQuestions });
  };

  const handleRemoveOption = (qIndex: number, oIndex: number) => {
    if (!storeQuestions) return;
    const newQuestions = [...storeQuestions.questions];
    if (newQuestions[qIndex].options) {
      newQuestions[qIndex].options = newQuestions[qIndex].options!.filter((_, i) => i !== oIndex);
      setStoreQuestions({ questions: newQuestions });
    }
  };

  const handleSaveQuestions = async () => {
    if (!storeId || !storeQuestions) return;
    setIsSaving(true);
    try {
      await updateStoreQuestions(storeId, storeQuestions);
      toast({
        title: "保存完了",
        description: "アンケート設定が正常に保存されました。",
      });
    } catch (error) {
      console.error("Error saving survey questions:", error);
      toast({
        title: "エラー",
        description: "設定の保存中にエラーが発生しました。",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="text-center p-8">読み込み中...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>アンケート設定</CardTitle>
        <CardDescription>
          お客様に回答していただくアンケートの質問を作成・編集します。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {storeQuestions && storeQuestions.questions.length > 0 ? (
          storeQuestions.questions.map((question, qIndex) => (
            <div key={question.id} className="p-4 border rounded-lg space-y-4 bg-gray-50/50">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor={`question-${qIndex}`}>質問文</Label>
                  <Input
                    id={`question-${qIndex}`}
                    value={question.label}
                    onChange={(e) => handleQuestionChange(qIndex, e.target.value)}
                    placeholder="例：お料理の味はいかがでしたか？"
                  />
                </div>
                <div className="space-y-2">
                  <Label>質問タイプ</Label>
                  <Select
                    value={question.type}
                    onValueChange={(value: "text" | "radio" | "checkbox") =>
                      handleQuestionTypeChange(qIndex, value)
                    }
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="タイプを選択" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">自由記述</SelectItem>
                      <SelectItem value="radio">単一選択</SelectItem>
                      <SelectItem value="checkbox">複数選択</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {(question.type === "radio" || question.type === "checkbox") && (
                <div className="space-y-3 pt-2">
                  <Label className="font-medium">選択肢</Label>
                  <div className="space-y-2">
                    {question.options?.map((option, oIndex) => (
                      <div key={oIndex} className="flex items-center gap-2">
                        <Input
                          value={option}
                          onChange={(e) =>
                            handleOptionChange(qIndex, oIndex, e.target.value)
                          }
                          placeholder={`選択肢 ${oIndex + 1}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveOption(qIndex, oIndex)}
                          aria-label="選択肢を削除"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddOption(qIndex)}
                  >
                    選択肢を追加
                  </Button>
                </div>
              )}
               <div className="flex justify-end">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveQuestion(qIndex)}
                    className="text-red-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    質問を削除
                  </Button>
               </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 px-6 border-2 border-dashed rounded-lg">
            <h3 className="text-lg font-medium text-gray-700">
              まだ質問がありません
            </h3>
            <p className="text-sm text-gray-500 mt-2 mb-4">
              下のボタンから最初の質問を追加するか、テンプレートを読み込めます。
            </p>
            <Button onClick={handleLoadDefaultQuestions}>
              テンプレートから作成
            </Button>
          </div>
        )}

        <Button variant="outline" onClick={handleAddQuestion} className="w-full">
          新しい質問を追加
        </Button>
      </CardContent>
      <CardFooter className="flex justify-end">
        <Button onClick={handleSaveQuestions} disabled={isSaving}>
          {isSaving ? "保存中..." : "アンケートを保存"}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default StoreSurveySettings; 