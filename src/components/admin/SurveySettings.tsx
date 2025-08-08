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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { SurveyQuestion } from "@/types/review";
import { defaultSurveyQuestions } from "@/lib/surveyQuestionsPrompt";
import { db, auth } from "@/lib/firebase";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";

const SurveySettings = () => {
  const [questions, setQuestions] = useState<string[]>([]);
  const [storeInfo, setStoreInfo] = useState({
    name: "",
    address: "",
    phone: "",
    businessHours: "",
  });
  const { toast } = useToast();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    // Get store ID from user email
    const storeId = user.email?.split('@')[0];
    if (!storeId) return;

    // Subscribe to store settings
    const storeRef = doc(db, "stores", storeId);
    const unsubscribe = onSnapshot(storeRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setQuestions(data.surveyQuestions || []);
        setStoreInfo({
          name: data.name || "",
          address: data.address || "",
          phone: data.phone || "",
          businessHours: data.businessHours || "",
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSaveSettings = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const storeId = user.email?.split('@')[0];
    if (!storeId) return;

    try {
      const storeRef = doc(db, "stores", storeId);
      await updateDoc(storeRef, {
        surveyQuestions: questions,
        ...storeInfo
      });

      toast({
        title: "設定を保存しました",
        description: "アンケート設定と店舗情報が更新されました",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "エラー",
        description: "設定の保存に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleQuestionChange = (index: number, value: string) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index] = value;
    setQuestions(updatedQuestions);
  };

  const addQuestion = () => {
    setQuestions([...questions, ""]);
  };

  const removeQuestion = (index: number) => {
    const updatedQuestions = [...questions];
    updatedQuestions.splice(index, 1);
    setQuestions(updatedQuestions);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>店舗情報</CardTitle>
          <CardDescription>
            アンケートやレビューに表示される店舗の基本情報を設定します
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="storeName">店舗名</Label>
              <Input
                id="storeName"
                value={storeInfo.name}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="storeAddress">住所</Label>
              <Input
                id="storeAddress"
                value={storeInfo.address}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, address: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="storePhone">電話番号</Label>
              <Input
                id="storePhone"
                value={storeInfo.phone}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="storeBusinessHours">営業時間</Label>
              <Input
                id="storeBusinessHours"
                value={storeInfo.businessHours}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, businessHours: e.target.value })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>アンケート設定</CardTitle>
          <CardDescription>
            お客様に表示されるアンケートの質問内容を編集します
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {questions.map((question, questionIndex) => (
              <div key={questionIndex} className="space-y-4 border-b pb-6 last:border-0">
                <div className="flex justify-between items-start">
                  <h3 className="font-medium">質問 {questionIndex + 1}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => removeQuestion(questionIndex)}
                  >
                    削除
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`q${questionIndex}-label`}>質問文</Label>
                    <Input
                      id={`q${questionIndex}-label`}
                      value={question}
                      onChange={(e) =>
                        handleQuestionChange(questionIndex, e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            ))}

            <Button
              variant="outline"
              className="w-full border-dashed"
              onClick={addQuestion}
            >
              質問を追加
            </Button>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-6">
          <Button
            className="bg-brand-600 hover:bg-brand-700"
            onClick={handleSaveSettings}
          >
            設定を保存
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default SurveySettings;
