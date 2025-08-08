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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Store, Users, Settings, Plus } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, doc, updateDoc, addDoc, query, orderBy } from "firebase/firestore";

interface StoreData {
  id: string;
  name: string;
  paymentStatus: "paid" | "unconfirmed";
  accountStatus: "active" | "inactive";
  lastLogin?: string;
  googleMapsUrl?: string;
}

const StoreManagement = () => {
  const [stores, setStores] = useState<StoreData[]>([]);
  const [newStoreName, setNewStoreName] = useState("");
  const { toast } = useToast();
  const [reviewPrompt, setReviewPrompt] = useState("");
  const [replyPrompt, setReplyPrompt] = useState("");

  useEffect(() => {
    // Subscribe to stores collection
    const storesRef = collection(db, "stores");
    const q = query(storesRef, orderBy("name"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const storesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StoreData[];
      
      setStores(storesData);
    });

    // Load prompts from Firestore
    const promptsRef = doc(db, "settings", "prompts");
    const promptsUnsubscribe = onSnapshot(promptsRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setReviewPrompt(data.reviewPrompt || "");
        setReplyPrompt(data.replyPrompt || "");
      }
    });

    return () => {
      unsubscribe();
      promptsUnsubscribe();
    };
  }, []);

  const handleSavePrompts = async () => {
    try {
      const promptsRef = doc(db, "settings", "prompts");
      await updateDoc(promptsRef, {
        reviewPrompt,
        replyPrompt
      });

      toast({
        title: "プロンプトを保存しました",
        description: "レビュー生成と返信文のプロンプトが更新されました。",
      });
    } catch (error) {
      console.error("Error saving prompts:", error);
      toast({
        title: "エラー",
        description: "プロンプトの保存に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handlePaymentStatusChange = async (storeId: string, status: "paid" | "unconfirmed") => {
    try {
      const storeRef = doc(db, "stores", storeId);
      await updateDoc(storeRef, { paymentStatus: status });

      toast({
        title: "支払い状況を更新しました",
        description: `店舗 ${storeId} の支払い状況を「${
          status === "paid" ? "支払い済み" : "未確認"
        }」に変更しました`,
      });
    } catch (error) {
      console.error("Error updating payment status:", error);
      toast({
        title: "エラー",
        description: "支払い状況の更新に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleAccountStatusChange = async (storeId: string, status: "active" | "inactive") => {
    try {
      const storeRef = doc(db, "stores", storeId);
      await updateDoc(storeRef, { accountStatus: status });

      toast({
        title: "アカウント状況を更新しました",
        description: `店舗 ${storeId} のアカウントを「${
          status === "active" ? "有効" : "無効"
        }」に変更しました`,
      });
    } catch (error) {
      console.error("Error updating account status:", error);
      toast({
        title: "エラー",
        description: "アカウント状況の更新に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleGoogleMapsUrlChange = async (storeId: string, url: string) => {
    try {
      const storeRef = doc(db, "stores", storeId);
      await updateDoc(storeRef, { googleMapsUrl: url });
      toast({
        title: "GoogleマップURLを更新しました",
        description: `店舗 ${storeId} のGoogleマップURLを変更しました`,
      });
    } catch (error) {
      console.error("Error updating Google Maps URL:", error);
      toast({
        title: "エラー",
        description: "GoogleマップURLの更新に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleAddStore = async () => {
    if (!newStoreName.trim()) {
      toast({
        title: "エラー",
        description: "店舗名を入力してください",
        variant: "destructive",
      });
      return;
    }

    try {
      const storesRef = collection(db, "stores");
      const newStore = {
        name: newStoreName,
        paymentStatus: "unconfirmed",
        accountStatus: "active",
        createdAt: new Date().toISOString()
      };

      const docRef = await addDoc(storesRef, newStore);
      
      setNewStoreName("");
      toast({
        title: "新店舗を追加しました",
        description: `店舗ID: ${docRef.id}、店舗名: ${newStoreName}`,
      });
    } catch (error) {
      console.error("Error adding store:", error);
      toast({
        title: "エラー",
        description: "店舗の追加に失敗しました",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Plus className="w-5 h-5" />
            新店舗追加
          </CardTitle>
          <CardDescription className="text-sm">
            新しい店舗アカウントを追加します
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="店舗名を入力"
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleAddStore}>追加</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Store className="w-5 h-5" />
            店舗一覧管理
          </CardTitle>
          <CardDescription className="text-sm">
            各店舗の支払い状況とアカウント状況を管理します
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs sm:text-sm">店舗ID</TableHead>
                  <TableHead className="text-xs sm:text-sm">店舗名</TableHead>
                  <TableHead className="text-xs sm:text-sm">
                    支払い状況
                  </TableHead>
                  <TableHead className="text-xs sm:text-sm">
                    アカウント状況
                  </TableHead>
                  <TableHead className="text-xs sm:text-sm">
                    最終ログイン
                  </TableHead>
                  <TableHead className="text-xs sm:text-sm">GoogleマップURL</TableHead>
                  <TableHead className="text-xs sm:text-sm">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stores.map((store) => (
                  <TableRow key={store.id}>
                    <TableCell className="font-medium">{store.id}</TableCell>
                    <TableCell>{store.name}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          store.paymentStatus === "paid"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {store.paymentStatus === "paid"
                          ? "支払い済み"
                          : "未確認"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          store.accountStatus === "active"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {store.accountStatus === "active" ? "有効" : "無効"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {store.lastLogin || "未ログイン"}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="url"
                        placeholder="GoogleマップURLを入力"
                        value={store.googleMapsUrl || ""}
                        onChange={e => handleGoogleMapsUrlChange(store.id, e.target.value)}
                        className="w-48 text-xs"
                      />
                    </TableCell>
                    <TableCell className="space-y-2">
                      <Select
                        value={store.paymentStatus}
                        onValueChange={(value: "paid" | "unconfirmed") =>
                          handlePaymentStatusChange(store.id, value)
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="paid">支払い済み</SelectItem>
                          <SelectItem value="unconfirmed">未確認</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-32"
                        onClick={() =>
                          handleAccountStatusChange(
                            store.id,
                            store.accountStatus === "active"
                              ? "inactive"
                              : "active"
                          )
                        }
                      >
                        <Settings className="w-3 h-3 mr-1" />
                        {store.accountStatus === "active" ? "無効化" : "有効化"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            プロンプト管理
          </CardTitle>
          <CardDescription className="text-sm">
            レビューと返信文生成に使用するプロンプトを編集できます
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              レビュー生成プロンプト
            </label>
            <textarea
              value={reviewPrompt}
              onChange={(e) => setReviewPrompt(e.target.value)}
              rows={5}
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              返信文生成プロンプト
            </label>
            <textarea
              value={replyPrompt}
              onChange={(e) => setReplyPrompt(e.target.value)}
              rows={5}
              className="w-full border rounded-md p-2 text-sm"
            />
          </div>
          <Button
            onClick={handleSavePrompts}
            className="bg-brand-600 hover:bg-brand-700"
          >
            プロンプトを保存
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default StoreManagement;
