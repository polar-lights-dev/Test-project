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
import { doc, setDoc, getDoc, addDoc, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import { useGlobalSettings } from "@/hooks/use-global-settings";

const StoreSignup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [businessHours, setBusinessHours] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const globalSettingsHook = useGlobalSettings();

  // Check if new registration is enabled
  useEffect(() => {
    if (!globalSettingsHook.loading && !globalSettingsHook.settings.newRegistrationEnabled) {
      toast({
        title: "新規登録は停止中です",
        description: "現在、新規店舗の登録は受け付けておりません",
        variant: "destructive",
      });
      navigate("/store/login");
    }
  }, [globalSettingsHook.settings.newRegistrationEnabled, globalSettingsHook.loading, navigate, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Double-check registration is enabled before proceeding
    if (!globalSettingsHook.settings.newRegistrationEnabled) {
      toast({
        title: "新規登録は停止中です",
        description: "現在、新規店舗の登録は受け付けておりません",
        variant: "destructive",
      });
      navigate("/store/login");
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
      // Check if email already exists
      const storesRef = collection(db, "stores");
      const emailQuery = query(storesRef, where("email", "==", email));
      const emailSnapshot = await getDocs(emailQuery);

      if (!emailSnapshot.empty) {
        toast({
          title: "登録失敗",
          description: "このメールアドレスは既に使用されています。",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Create Firebase auth user with actual email
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Create store document in Firestore with automatic ID generation
      const storeData = {
        email,
        name: storeName,
        address,
        phone,
        businessHours,
        paymentStatus: "unconfirmed",
        accountStatus: "active",
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        surveyQuestions: []
      };

      const docRef = await addDoc(collection(db, "stores"), storeData);
      
      // Update the document to include the auto-generated ID
      await updateDoc(docRef, {
        id: docRef.id
      });

      toast({
        title: "登録成功",
        description: `店舗アカウントが作成されました。店舗ID: ${docRef.id}`,
      });
      navigate("/store/login");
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

  return (
    <div className="min-h-screen flex flex-col bg-gradient-pattern">
      <Header />
      <main className="flex-1 container max-w-md py-12 px-4 flex items-center justify-center">
        <Card className="w-full p-6 shadow-lg border border-gray-200 animate-fade-in">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-brand-700">
              店舗アカウント登録
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              店舗情報を入力してアカウントを作成してください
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
              <Label htmlFor="storeName">店舗名</Label>
              <Input
                id="storeName"
                placeholder="店舗名を入力"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">住所</Label>
              <Input
                id="address"
                placeholder="住所を入力"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">電話番号</Label>
              <Input
                id="phone"
                placeholder="電話番号を入力"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="businessHours">営業時間</Label>
              <Input
                id="businessHours"
                placeholder="営業時間を入力"
                value={businessHours}
                onChange={(e) => setBusinessHours(e.target.value)}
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
                onClick={() => navigate("/store/login")}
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

export default StoreSignup; 