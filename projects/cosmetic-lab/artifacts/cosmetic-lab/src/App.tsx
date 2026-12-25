import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";

import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter } from "@/components/ui/sidebar";
import { Beaker, Users, Sparkles, Box, Droplets, Factory, ShieldCheck, FileText, Briefcase, TrendingUp, Settings, LogOut, Search } from "lucide-react";

import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import AnalysisPage from "@/pages/analysis";
import RecommendPage from "@/pages/recommend";
import IngredientsPage from "@/pages/ingredients";
import ProductsPage from "@/pages/products";
import ManufacturingPage from "@/pages/manufacturing";
import QualityPage from "@/pages/quality";
import ReportsPage from "@/pages/reports";
import B2bPage from "@/pages/b2b";
import AdsPage from "@/pages/ads";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  if (!user) {
    return <LoginPage />;
  }

  const menu = [
    { title: "관리자 대시보드", icon: TrendingUp, url: "/" },
    { title: "피부·생활 데이터 분석", icon: Users, url: "/analysis" },
    { title: "AI 맞춤형 소재 조합 추천", icon: Sparkles, url: "/recommend" },
    { title: "기능성 원료 DB", icon: Droplets, url: "/ingredients" },
    { title: "맞춤형 제품 설계", icon: Box, url: "/products" },
    { title: "제조 공정 관리", icon: Factory, url: "/manufacturing" },
    { title: "시제품·품질검증 관리", icon: ShieldCheck, url: "/quality" },
    { title: "고객 리포트", icon: FileText, url: "/reports" },
    { title: "B2B 브랜드/OEM 관리", icon: Briefcase, url: "/b2b" },
    { title: "광고·마케팅 성과 관리", icon: Search, url: "/ads" },
    { title: "설정", icon: Settings, url: "/settings" },
  ];

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 font-serif text-primary">
            <Beaker className="h-6 w-6" />
            <div>
              <div className="font-bold tracking-wider">AI LAB</div>
              <div className="text-[10px] uppercase opacity-70">Cosmetic Lab</div>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarMenu>
              {menu.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton 
                    isActive={location === item.url || (item.url !== "/" && location.startsWith(item.url))}
                    onClick={() => setLocation(item.url)}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground border-t pt-4">
            <div className="flex flex-col">
              <span className="font-medium text-foreground">{user?.username}</span>
              <span className="text-xs">{user?.role}</span>
            </div>
            <button onClick={logout} className="p-2 hover:text-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <main className="flex-1 overflow-auto bg-background/50">
        <header className="h-14 border-b bg-card/50 backdrop-blur flex items-center px-6 sticky top-0 z-10">
          <h1 className="font-serif text-lg font-medium text-primary">AI Cosmetic Lab</h1>
        </header>
        <div className="p-6 max-w-[1400px] mx-auto">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/">
        <AppShell>
          <DashboardPage />
        </AppShell>
      </Route>
      <Route path="/analysis">
        <AppShell>
          <AnalysisPage />
        </AppShell>
      </Route>
      <Route path="/recommend">
        <AppShell>
          <RecommendPage />
        </AppShell>
      </Route>
      <Route path="/ingredients">
        <AppShell>
          <IngredientsPage />
        </AppShell>
      </Route>
      <Route path="/products">
        <AppShell>
          <ProductsPage />
        </AppShell>
      </Route>
      <Route path="/manufacturing">
        <AppShell>
          <ManufacturingPage />
        </AppShell>
      </Route>
      <Route path="/quality">
        <AppShell>
          <QualityPage />
        </AppShell>
      </Route>
      <Route path="/reports">
        <AppShell>
          <ReportsPage />
        </AppShell>
      </Route>
      <Route path="/b2b">
        <AppShell>
          <B2bPage />
        </AppShell>
      </Route>
      <Route path="/ads">
        <AppShell>
          <AdsPage />
        </AppShell>
      </Route>
      <Route path="/settings">
        <AppShell>
          <SettingsPage />
        </AppShell>
      </Route>
      <Route>
        <AppShell>
          <div className="p-12 text-center text-muted-foreground">
            <h2 className="text-2xl font-serif mb-2">Page Not Found</h2>
            <p>The requested module does not exist.</p>
          </div>
        </AppShell>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
