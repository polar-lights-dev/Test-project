import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Settings, Globe, Lock } from "lucide-react";
import { getGlobalSettings, setGlobalSettings, defaultGlobalSettings } from "@/lib/utils";

const GlobalSettings = () => {
  const [systemSettings, setSystemSettings] = useState(defaultGlobalSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Load current settings on component mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const currentSettings = await getGlobalSettings();
        setSystemSettings(currentSettings);
      } catch (error) {
        console.error("Error loading settings:", error);
        toast({
          title: "設定の読み込みに失敗しました",
          description: "デフォルト設定を使用します",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadSettings();
  }, [toast]);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await setGlobalSettings(systemSettings);
      toast({
        title: "設定を保存しました",
        description: "システム全体の設定が更新されました",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "設定の保存に失敗しました",
        description: "エラーが発生しました。もう一度お試しください。",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleMaintenanceModeToggle = (enabled: boolean) => {
    setSystemSettings(prev => ({ ...prev, maintenanceMode: enabled }));
    
    toast({
      title: enabled ? "メンテナンスモードを有効にしました" : "メンテナンスモードを無効にしました",
      description: enabled ? "新規アクセスが制限されます" : "通常運用に戻りました",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Settings className="w-5 h-5" />
              システム制御
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">設定を読み込み中...</div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            システム制御
          </CardTitle>
          <CardDescription className="text-sm">
            システム全体の動作を制御します
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>メンテナンスモード</Label>
              <p className="text-sm text-gray-500">
                有効にすると新規アクセスを制限します
              </p>
            </div>
            <Switch
              checked={systemSettings.maintenanceMode}
              onCheckedChange={handleMaintenanceModeToggle}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>新規登録受付</Label>
              <p className="text-sm text-gray-500">
                新しい店舗の登録を受け付けるかどうか
              </p>
            </div>
            <Switch
              checked={systemSettings.newRegistrationEnabled}
              onCheckedChange={(checked) => 
                setSystemSettings(prev => ({ ...prev, newRegistrationEnabled: checked }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="gracePeriod">支払い猶予期間（日数）</Label>
            <Input
              id="gracePeriod"
              type="number"
              value={systemSettings.defaultPaymentGracePeriod}
              onChange={(e) => 
                setSystemSettings(prev => ({ 
                  ...prev, 
                  defaultPaymentGracePeriod: parseInt(e.target.value) || 0 
                }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="supportEmail">サポートメールアドレス</Label>
            <Input
              id="supportEmail"
              type="email"
              value={systemSettings.supportEmail}
              onChange={(e) => 
                setSystemSettings(prev => ({ ...prev, supportEmail: e.target.value }))
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Globe className="w-5 h-5" />
            システムメッセージ
          </CardTitle>
          <CardDescription className="text-sm">
            全店舗に表示するお知らせメッセージを設定します
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="systemMessage">システムメッセージ</Label>
            <Textarea
              id="systemMessage"
              placeholder="重要なお知らせがある場合はここに入力してください"
              value={systemSettings.systemMessage}
              onChange={(e) => 
                setSystemSettings(prev => ({ ...prev, systemMessage: e.target.value }))
              }
              className="min-h-[100px]"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button 
          onClick={handleSaveSettings} 
          className="px-8"
          disabled={isSaving}
        >
          {isSaving ? "保存中..." : "設定を保存"}
        </Button>
      </div>
    </div>
  );
};

export default GlobalSettings;
