import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Copy, ExternalLink } from "lucide-react";

interface SurveyLinkGeneratorProps {
  storeId: string;
  storeName: string;
}

const SurveyLinkGenerator = ({ storeId, storeName }: SurveyLinkGeneratorProps) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  
  const surveyUrl = `${window.location.origin}/survey/${storeId}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(surveyUrl);
      setCopied(true);
      toast({
        title: "リンクをコピーしました",
        description: "お客様に共有できるリンクがクリップボードにコピーされました",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "コピーに失敗しました",
        description: "手動でリンクをコピーしてください",
        variant: "destructive",
      });
    }
  };

  const handleOpenSurvey = () => {
    window.open(surveyUrl, "_blank");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>アンケートリンク</CardTitle>
        <CardDescription>
          お客様に共有するアンケートリンクを生成します
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="survey-link">アンケートURL</Label>
          <div className="flex gap-2">
            <Input
              id="survey-link"
              value={surveyUrl}
              readOnly
              className="flex-1"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyLink}
              className="shrink-0"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={handleOpenSurvey}
            className="flex-1"
            variant="outline"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            アンケートをプレビュー
          </Button>
        </div>

        <div className="text-sm text-gray-500 space-y-2">
          <p>このリンクを以下の方法でお客様に共有できます：</p>
          <ul className="list-disc list-inside space-y-1">
            <li>QRコードとして印刷して店舗に掲示</li>
            <li>SNSやメールで直接送信</li>
            <li>レシートや名刺に印刷</li>
            <li>店舗のウェブサイトに掲載</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default SurveyLinkGenerator; 