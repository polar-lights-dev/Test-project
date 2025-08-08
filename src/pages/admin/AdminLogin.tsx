import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useGlobalSettings } from "@/hooks/use-global-settings";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [secretVerified, setSecretVerified] = useState(false);
  const [secretAttempt, setSecretAttempt] = useState("");
  const SECRET_KEY = "tomu4000";
  const globalSettingsHook = useGlobalSettings();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Sign in with the actual email
      await signInWithEmailAndPassword(auth, email, password);

      // Verify admin status in Firestore
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", email));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data();
        if (userData.isAdmin) {
          navigate("/admin/super");
          toast({
            title: "ログイン成功",
            description: "管理画面へようこそ",
          });
        } else {
          toast({
            title: "ログイン失敗",
            description: "管理者権限がありません",
            variant: "destructive",
          });
          await auth.signOut();
        }
      } else {
        toast({
          title: "ログイン失敗",
          description: "メールアドレスまたはパスワードが間違っています",
          variant: "destructive",
        });
        await auth.signOut();
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "ログイン失敗",
        description: "メールアドレスまたはパスワードが間違っています",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!secretVerified) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-pattern px-4">
        <Card className="max-w-sm w-full p-6 text-center space-y-4">
          <h2 className="text-lg font-bold">管理者専用アクセス</h2>
          <p className="text-sm text-gray-500">
            このページは管理者専用です。アクセスパスワードを入力してください。
          </p>
          <Input
            type="password"
            placeholder="アクセスパスワード"
            value={secretAttempt}
            onChange={(e) => setSecretAttempt(e.target.value)}
          />
          <Button
            onClick={() => {
              if (secretAttempt === SECRET_KEY) {
                setSecretVerified(true);
              } else {
                toast({
                  title: "認証失敗",
                  description: "アクセスパスワードが間違っています",
                  variant: "destructive",
                });
              }
            }}
          >
            認証する
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-pattern">
      <Header />
      <main className="flex-1 container max-w-md py-12 px-4 flex items-center justify-center">
        <Card className="w-full p-6 shadow-lg border border-gray-200 animate-fade-in">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-brand-700">
              管理者ログイン
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              管理画面にアクセスするにはログインしてください
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                type="email"
                placeholder="メールアドレスを入力"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                  onClick={() => navigate("/admin/signup")}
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

export default AdminLogin;
