import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useGlobalSettings } from "@/hooks/use-global-settings";

const AdminSignup = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [secretVerified, setSecretVerified] = useState(false);
  const [secretAttempt, setSecretAttempt] = useState("");
  const SECRET_KEY = "tomu4000";
  const { toast } = useToast();
  const navigate = useNavigate();
  const globalSettingsHook = useGlobalSettings();

  // Check if new registration is enabled
  useEffect(() => {
    if (!globalSettingsHook.loading && !globalSettingsHook.settings.newRegistrationEnabled) {
      toast({
        title: "新規登録は停止中です",
        description: "現在、新規管理者の登録は受け付けておりません",
        variant: "destructive",
      });
      navigate("/admin");
    }
  }, [globalSettingsHook.settings.newRegistrationEnabled, globalSettingsHook.loading, navigate, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Double-check registration is enabled before proceeding
    if (!globalSettingsHook.settings.newRegistrationEnabled) {
      toast({
        title: "新規登録は停止中です",
        description: "現在、新規管理者の登録は受け付けておりません",
        variant: "destructive",
      });
      navigate("/admin");
      return;
    }

    setIsLoading(true);

    if (password !== confirmPassword) {
      toast({
        title: "パスワードが一致しません",
        description: "パスワードと確認用パスワードが一致しているか確認してください",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      // Create Firebase auth user with actual email
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Create admin document in Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        username,
        email,
        isAdmin: true,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      });

      toast({
        title: "登録成功",
        description: "管理者アカウントが作成されました",
      });
      navigate("/admin");
    } catch (error: any) {
      console.error("Signup error:", error);
      let errorMessage = "登録に失敗しました";
      
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "このメールアドレスは既に使用されています";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "パスワードが弱すぎます";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "無効なメールアドレスです";
      }

      toast({
        title: "登録失敗",
        description: errorMessage,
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
              管理者アカウント登録
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              管理者情報を入力してアカウントを作成してください
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">ユーザー名</Label>
              <Input
                id="username"
                placeholder="ユーザー名を入力"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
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
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">パスワード（確認）</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="パスワードを再入力"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-brand-600 hover:bg-brand-700"
              disabled={isLoading}
            >
              {isLoading ? "登録中..." : "アカウントを作成"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm text-gray-500">
            <p>
              すでにアカウントをお持ちの方は
              <Button
                variant="link"
                className="text-brand-600 hover:text-brand-700"
                onClick={() => navigate("/admin")}
              >
                ログイン
              </Button>
            </p>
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

export default AdminSignup; 