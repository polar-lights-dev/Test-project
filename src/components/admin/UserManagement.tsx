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
import { useToast } from "@/hooks/use-toast";
import { UserSettings } from "@/types/review";
import { Users, Settings } from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";

const UserManagement = () => {
  const [userSettings, setUserSettings] = useState<UserSettings>({
    isAdmin: false,
    paymentStatus: "unconfirmed"
  });
  const { toast } = useToast();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    // Subscribe to user settings
    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setUserSettings(doc.data() as UserSettings);
      }
    });

    return () => unsubscribe();
  }, []);

  const handlePaymentStatusChange = async (status: "paid" | "unconfirmed") => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { paymentStatus: status });
      
      toast({
        title: "支払い状況を更新しました",
        description: `支払い状況を「${status === "paid" ? "支払い済み" : "未確認"}」に変更しました`,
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

  const handleAdminStatusChange = async (isAdmin: boolean) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { isAdmin });
      
      toast({
        title: "管理者権限を更新しました",
        description: `管理者権限を「${isAdmin ? "有効" : "無効"}」に変更しました`,
      });
    } catch (error) {
      console.error("Error updating admin status:", error);
      toast({
        title: "エラー",
        description: "管理者権限の更新に失敗しました",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <Users className="w-5 h-5" />
          ユーザー管理
        </CardTitle>
        <CardDescription className="text-sm">
          ユーザーの支払い状況と権限を管理します
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs sm:text-sm">ユーザー</TableHead>
                <TableHead className="text-xs sm:text-sm">支払い状況</TableHead>
                <TableHead className="text-xs sm:text-sm">管理者権限</TableHead>
                <TableHead className="text-xs sm:text-sm">アクション</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">現在のユーザー</TableCell>
                <TableCell>
                  <Badge
                    variant={userSettings.paymentStatus === "paid" ? "secondary" : "destructive"}
                  >
                    {userSettings.paymentStatus === "paid" ? "支払い済み" : "未確認"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={userSettings.isAdmin ? "secondary" : "outline"}
                  >
                    {userSettings.isAdmin ? "管理者" : "一般ユーザー"}
                  </Badge>
                </TableCell>
                <TableCell className="">
                  <Select
                    value={userSettings.paymentStatus}
                    onValueChange={handlePaymentStatusChange}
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
                    className="mt-2"
                    onClick={() => handleAdminStatusChange(!userSettings.isAdmin)}
                  >
                    <Settings className="w-3 h-3 " />
                    {userSettings.isAdmin ? "管理者解除" : "管理者設定"}
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserManagement;
