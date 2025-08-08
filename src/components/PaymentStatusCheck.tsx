import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";

interface StoreData {
  id: string;
  name: string;
  email: string;
  paymentStatus: "paid" | "unconfirmed";
  accountStatus: "active" | "inactive";
}

const PaymentStatusCheck = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/store/login");
        return;
      }

      // Get store data using email
      const storesRef = collection(db, "stores");
      const q = query(storesRef, where("email", "==", user.email));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const storeDoc = querySnapshot.docs[0];
        const data = {
          id: storeDoc.id,
          ...storeDoc.data()
        } as StoreData;
        
        setStoreData(data);
        setIsLoading(false);

        if (data.accountStatus === "inactive") {
          toast({
            title: "アカウントが無効化されています",
            description: "管理者にお問い合わせください",
            variant: "destructive",
          });
          navigate("/store/login");
        }
      } else {
        toast({
          title: "エラー",
          description: "店舗情報が見つかりません",
          variant: "destructive",
        });
        navigate("/store/login");
      }
    });

    return () => unsubscribe();
  }, [navigate, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-pattern">
        <Card className="w-full max-w-md p-6 text-center">
          <p className="text-gray-600">読み込み中...</p>
        </Card>
      </div>
    );
  }

  if (!storeData || storeData.paymentStatus === "unconfirmed") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-pattern">
        <Card className="w-full max-w-md p-6 text-center">
          <h2 className="text-xl font-bold text-brand-700 mb-4">
            支払い確認が必要です
          </h2>
          <p className="text-gray-600 mb-4">
            このアカウントは支払い確認が完了していません。
            <br />
            管理者にお問い合わせください。
          </p>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default PaymentStatusCheck;
