
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { StoreSetting } from "@/types/review";
import { useForm } from "react-hook-form";

interface StoreSettingsProps {
  settings: StoreSetting;
  onSave: (settings: StoreSetting) => void;
}

const StoreSettings = ({ settings, onSave }: StoreSettingsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<StoreSetting>({
    defaultValues: settings
  });

  const handleSubmit = form.handleSubmit((data) => {
    setIsLoading(true);
    
    // Simulate API call delay
    setTimeout(() => {
      onSave(data);
      setIsLoading(false);
    }, 500);
  });

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <FormField
          control={form.control}
          name="storeName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>店舗名</FormLabel>
              <FormControl>
                <Input placeholder="店舗名" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="productName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>主力商品名</FormLabel>
              <FormControl>
                <Input placeholder="主力商品や特徴的なメニュー" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="additionalKeywords"
          render={({ field }) => (
            <FormItem>
              <FormLabel>検索キーワード</FormLabel>
              <FormControl>
                <Input placeholder="地域名やジャンルなど（例：五反田 ラーメン）" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="reviewPrompt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>レビュー生成プロンプト</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="レビュー生成のための指示文" 
                  className="min-h-[150px]" 
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="replyPrompt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>返信文生成プロンプト</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="返信文生成のための指示文" 
                  className="min-h-[150px]" 
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-center pt-4">
          <Button type="submit" className="w-full sm:w-auto px-8" disabled={isLoading}>
            {isLoading ? "保存中..." : "設定を保存"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default StoreSettings;
