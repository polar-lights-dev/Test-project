import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import StoreManagement from "@/components/admin/StoreManagement";
import GlobalSettings from "@/components/admin/GlobalSettings";
import GlobalPromptManagement from "@/components/admin/GlobalPromptManagement";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

const SuperAdminPage = () => {
  const [activeTab, setActiveTab] = useState("store-management");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate("/admin");
        toast({
          title: "アクセスが拒否されました",
          description: "ログインしてください",
          variant: "destructive",
        });
      }
    });

    return () => unsubscribe();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-pattern">
      <Header />

      <main className="flex-1 container max-w-6xl py-6 px-3 sm:py-8 sm:px-4 md:py-12">
        <div className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-gray-100 animate-fade-in">
          <div className="mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3 text-brand-700">
              総合管理画面
            </h1>
            <p className="text-gray-500 max-w-2xl text-sm sm:text-base">
              全店舗の管理と支払い状況の制御を行います。
            </p>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="flex justify-start items-center gap-1 mb-6 sm:mb-8 bg-white/80 backdrop-blur-sm border border-gray-200 p-1 rounded-lg shadow-sm overflow-x-auto">
              <TabsTrigger
                value="store-management"
                className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
              >
                店舗管理
              </TabsTrigger>
              <TabsTrigger
                value="global-settings"
                className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
              >
                全体設定
              </TabsTrigger>
              <TabsTrigger
                value="prompt-management"
                className="flex items-center justify-center text-xs sm:text-sm px-4 sm:px-6 data-[state=active]:bg-brand-600 data-[state=active]:text-white rounded-md transition-all duration-300 data-[state=active]:shadow-md"
              >
                プロンプト管理
              </TabsTrigger>
            </TabsList>

            <TabsContent value="store-management" className="animate-fade-in">
              <StoreManagement />
            </TabsContent>

            <TabsContent value="global-settings" className="animate-fade-in">
              <GlobalSettings />
            </TabsContent>

            <TabsContent value="prompt-management" className="animate-fade-in">
              <GlobalPromptManagement />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-white/80 bg-gradient-to-r from-brand-700 to-brand-600">
        <div className="container">
          © {new Date().getFullYear()} 口コミ無双. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default SuperAdminPage;
