import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";
import AdminPage from "./pages/admin/AdminPage";
import SuperAdminPage from "./pages/admin/SuperAdminPage";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminSignup from "./pages/admin/AdminSignup";
import StoreLogin from "./pages/store/StoreLogin";
import StoreSignup from "./pages/store/StoreSignup";
import StoreDashboard from "./pages/store/StoreDashboard";
import SurveyPage from "./pages/survey/SurveyPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SurveyPage />} />
          <Route path="/survey/:storeId" element={<SurveyPage />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/signup" element={<AdminSignup />} />
          <Route path="/admin/dashboard" element={<AdminPage />} />
          <Route path="/admin/super" element={<SuperAdminPage />} />
          <Route path="/store/login" element={<StoreLogin />} />
          <Route path="/store/signup" element={<StoreSignup />} />
          <Route path="/store/dashboard" element={<StoreDashboard />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
