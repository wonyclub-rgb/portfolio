import React from "react";
import { Link, useLocation } from "wouter";
import { useLogout, useGetCurrentUser } from "@workspace/api-client-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Loader2, LayoutDashboard, Users, Upload, BookOpen, BarChart3, History, Settings, LogOut, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const navItems = [
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard },
  { href: "/customers", label: "고객사 관리", icon: Users },
  { href: "/upload", label: "거래내역 업로드", icon: Upload },
  { href: "/journal", label: "AI 자동분개", icon: BookOpen },
  { href: "/reports", label: "월별 리포트", icon: BarChart3 },
  { href: "/history", label: "처리 이력", icon: History },
  { href: "/settings", label: "설정", icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const [location] = useLocation();

  const { data: user, isLoading, error } = useGetCurrentUser();
  const logout = useLogout();

  React.useEffect(() => {
    if (error && (error as any).status === 401) {
      setLocation("/login");
    }
  }, [error, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-slate-50/50">
        <Sidebar variant="inset" collapsible="none">
          <SidebarHeader className="border-b px-6 h-16 flex items-center justify-start">
            <div className="font-bold text-xl text-primary tracking-tight">TaxAuto AI</div>
          </SidebarHeader>
          <SidebarContent className="px-4 py-6">
            <SidebarMenu className="gap-2">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.href || location.startsWith(item.href + "/")}
                    className="font-medium px-4 py-2"
                  >
                    <Link href={item.href} className="flex items-center gap-3">
                      <item.icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="border-t p-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start px-2 py-6 h-auto hover:bg-slate-100">
                  <div className="flex items-center gap-3 w-full">
                    <Avatar className="h-10 w-10 border bg-primary/10">
                      <AvatarFallback className="text-primary font-bold">
                        {user.name.substring(0, 1)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-start flex-1 text-left">
                      <span className="text-sm font-semibold text-slate-900">{user.name}</span>
                      <span className="text-xs text-slate-500">{user.role === 'admin' ? '관리자' : '담당자'}</span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>계정 정보</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive font-medium cursor-pointer"
                  onClick={() => {
                    logout.mutate(undefined, {
                      onSuccess: () => setLocation("/login"),
                    });
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  로그아웃
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex-1 flex flex-col min-w-0 bg-transparent">
          <header className="h-16 border-b bg-white flex items-center px-8 shrink-0 shadow-sm z-10 sticky top-0">
            <div className="flex-1">
              <h1 className="text-lg font-semibold text-slate-800 tracking-tight">
                {navItems.find((n) => location.startsWith(n.href))?.label || "TaxAuto AI"}
              </h1>
            </div>
          </header>
          <main className="flex-1 p-8 overflow-y-auto w-full max-w-[1400px] mx-auto">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
