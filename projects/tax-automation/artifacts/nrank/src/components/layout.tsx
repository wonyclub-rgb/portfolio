import { useEffect } from "react";
import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "./ui/sidebar";
import { BarChart3, Box, FileText, KeyRound, LogOut, Settings as SettingsIcon, ShieldAlert, Target, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useGetCurrentUser();
  const [, setLocation] = useLocation();
  const logout = useLogout();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center bg-gray-50"><Skeleton className="h-12 w-12 rounded-full" /></div>;
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-slate-50 text-slate-900">
        <Sidebar className="border-r border-slate-200">
          <SidebarHeader className="h-16 px-6 flex items-center border-b border-sidebar-border bg-sidebar text-sidebar-foreground font-bold text-xl">
            N-랭크 트래커
          </SidebarHeader>
          <SidebarContent className="bg-sidebar">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <Link href="/">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <BarChart3 className="w-5 h-5 mr-3" />
                        <span>대시보드</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/keywords">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <KeyRound className="w-5 h-5 mr-3" />
                        <span>키워드 관리</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/products">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <Box className="w-5 h-5 mr-3" />
                        <span>상품 관리</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/tracking">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <Target className="w-5 h-5 mr-3" />
                        <span>순위 추적 내역</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/report">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <FileText className="w-5 h-5 mr-3" />
                        <span>순위 보고서</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/automation">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <RefreshCw className="w-5 h-5 mr-3" />
                        <span>자동화 로그</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/settings">
                      <SidebarMenuButton className="text-slate-300 hover:text-white hover:bg-slate-800">
                        <SettingsIcon className="w-5 h-5 mr-3" />
                        <span>설정</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <div className="flex flex-col flex-1 min-w-0">
          <header className="h-16 flex items-center justify-between px-6 bg-white border-b border-slate-200">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h2 className="text-lg font-semibold text-slate-800">N-랭크 콘솔</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-slate-500 font-medium">
                {user.name} ({user.role})
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => logout.mutate(undefined, { onSuccess: () => setLocation("/login") })}
                className="text-slate-500 hover:text-slate-900"
              >
                <LogOut className="w-4 h-4 mr-2" />
                로그아웃
              </Button>
            </div>
          </header>
          <main className="flex-1 p-8 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
