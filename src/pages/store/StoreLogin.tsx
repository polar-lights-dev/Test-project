import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getStoreByStoreId } from "@/lib/storeUtils";
import { useGlobalSettings } from "@/hooks/use-global-settings";

const StoreLogin = () => {
  const [storeId, setStoreId] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const globalSettingsHook = useGlobalSettings();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Find the store by store ID
      const storeData = await getStoreByStoreId(storeId);

      if (!storeData) {
        toast({
          title: "ログイン失敗",
          description: "店舗IDが見つかりません",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const email = storeData.email;

      // 2. Sign in with the found email and entered password
      await signInWithEmailAndPassword(auth, email, password);

      if (storeData.accountStatus === "active") {
        navigate("/store/dashboard");
        toast({
          title: "ログイン成功",
          description: "店舗管理画面へようこそ",
        });
      } else {
        toast({
          title: "ログイン失敗",
          description: "このアカウントは無効化されています",
          variant: "destructive",
        });
        await auth.signOut();
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "ログイン失敗",
        description: "店舗IDまたはパスワードが間違っています",
        variant: "destructive",
      });
      await auth.signOut();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-pattern">
      <Header />
      <main className="flex-1 container max-w-md py-12 px-4 flex items-center justify-center">
        <Card className="w-full p-6 shadow-lg border border-gray-200 animate-fade-in">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-brand-700">
              店舗管理画面ログイン
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              店舗IDとパスワードを入力してください
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="storeId">店舗ID</Label>
              <Input
                id="storeId"
                type="text"
                placeholder="店舗IDを入力 (例: store001)"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">パスワード</Label>
              <Input
                id="password"
                type="password"
                placeholder="パスワードを入力"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-brand-600 hover:bg-brand-700"
              disabled={isLoading}
            >
              {isLoading ? "ログイン中..." : "ログイン"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm text-gray-500">
            {!globalSettingsHook.loading && globalSettingsHook.settings.newRegistrationEnabled ? (
              <p>
                アカウントをお持ちでない方は
                <Button
                  variant="link"
                  className="text-brand-600 hover:text-brand-700"
                  onClick={() => navigate("/store/signup")}
                >
                  新規登録
                </Button>
              </p>
            ) : !globalSettingsHook.loading ? (
              <p className="text-gray-400">
                現在、新規登録は受け付けておりません
              </p>
            ) : (
              <p className="text-gray-400">
                設定を読み込み中...
              </p>
            )}
          </div>
        </Card>
      </main>
      <footer className="py-4 text-center text-xs text-white/80 bg-gradient-to-r from-brand-700 to-brand-600">
        <div className="container">
          © {new Date().getFullYear()} 口コミ無双. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default StoreLogin;
