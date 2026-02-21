import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Planner from "./pages/Planner";
import Safety from "./pages/Safety";
import Diary from "./pages/Diary";
import Expenses from "./pages/Expenses";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Stay from "./pages/Stay";
import AllTrips from "./pages/AllTrips";
import Parking from "./pages/Parking";
import Food from "./pages/Food";
import NavigatePage from "./pages/Navigate";
import BottomNav from "./components/BottomNav";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

const ProtectedRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="max-w-lg mx-auto relative">
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/safety" element={<Safety />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/stay" element={<Stay />} />
        <Route path="/trips" element={<AllTrips />} />
        <Route path="/parking" element={<Parking />} />
        <Route path="/food" element={<Food />} />
        <Route path="/navigate" element={<NavigatePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <BottomNav />
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthRoute />} />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

const AuthRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );
  if (user) return <Navigate to="/" replace />;
  return <Auth />;
};

export default App;
