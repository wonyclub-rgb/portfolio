import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import { SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader } from "@/components/ui/sidebar";
import { Link } from "wouter";
import { Users, LayoutDashboard, FileSpreadsheet, CopyCheck, Tags, PhoneCall, KanbanSquare, PieChart, Settings, LogOut } from "lucide-react";

import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import Register from "./pages/register";
import Customers from "./pages/customers";
import Pipeline from "./pages/pipeline";
import Upload from "./pages/upload";
import Duplicates from "./pages/duplicates";
import TagsPage from "./pages/tags";
import Consultations from "./pages/consultations";
import Reports from "./pages/reports";
import SettingsPage from "./pages/settings";
import CustomerDetail from "./pages/customer-detail";

const queryClient = new QueryClient();

function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: user, error, isLoading } = useGetCurrentUser();
  const [, setLocation] = useLocation();
  const logout = useLogout();

  const unauthenticated = !isLoading && (Boolean(error) || !user);

  useEffect(() => {
    if (unauthenticated) {
      setLocation("/login");
    }
  }, [unauthenticated, setLocation]);

  if (isLoading) return null;
  if (unauthenticated) return null;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r">
          <SidebarHeader className="h-16 flex flex-col justify-center px-4 border-b">
            <h1 className="text-xl font-bold tracking-tight text-primary leading-tight">고객온 CRM</h1>
            {user?.organizationName ? (
              <p className="text-xs text-muted-foreground truncate">{user.organizationName}</p>
            ) : null}
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/"><LayoutDashboard className="mr-2" /> 대시보드</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/customers"><Users className="mr-2" /> 고객 관리</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/upload"><FileSpreadsheet className="mr-2" /> 일괄 등록</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/duplicates"><CopyCheck className="mr-2" /> 중복 관리</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/tags"><Tags className="mr-2" /> 태그 관리</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/consultations"><PhoneCall className="mr-2" /> 상담 이력</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/pipeline"><KanbanSquare className="mr-2" /> 영업 파이프라인</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/reports"><PieChart className="mr-2" /> 리포트</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/settings"><Settings className="mr-2" /> 설정</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            
            <SidebarGroup className="mt-auto">
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => logout.mutate(undefined, { onSuccess: () => setLocation("/login") })}>
                      <LogOut className="mr-2" /> 로그아웃
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        
        <main className="flex-1 flex flex-col overflow-auto bg-slate-50/30 dark:bg-slate-950/30">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route>
        <AppLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/customers" component={Customers} />
            <Route path="/customers/new" component={CustomerDetail} />
            <Route path="/customers/:id" component={CustomerDetail} />
            <Route path="/upload" component={Upload} />
            <Route path="/duplicates" component={Duplicates} />
            <Route path="/tags" component={TagsPage} />
            <Route path="/consultations" component={Consultations} />
            <Route path="/pipeline" component={Pipeline} />
            <Route path="/reports" component={Reports} />
            <Route path="/settings" component={SettingsPage} />
            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;