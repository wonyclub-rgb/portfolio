import { Link, useLocation } from "wouter";
import { useGetCurrentUser, useLogoutUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, CalendarDays, Calendar as CalendarIcon, MessageSquare, FileText, History, Settings, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const navigation = [
  { name: "대시보드", href: "/admin", icon: LayoutDashboard },
  { name: "환자 관리", href: "/admin/patients", icon: Users },
  { name: "예약 관리", href: "/admin/appointments", icon: CalendarDays },
  { name: "캘린더", href: "/admin/calendar", icon: CalendarIcon },
  { name: "메시지 템플릿", href: "/admin/templates", icon: MessageSquare },
  { name: "건강정보 콘텐츠", href: "/admin/contents", icon: FileText },
  { name: "발송 이력", href: "/admin/logs", icon: History },
  { name: "설정", href: "/admin/settings", icon: Settings },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetCurrentUser();
  const logout = useLogoutUser();
  const { toast } = useToast();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  if (isError || !user) {
    setLocation("/login");
    return null;
  }

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "로그아웃 되었습니다." });
        setLocation("/login");
      }
    });
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <div className="w-64 bg-white dark:bg-gray-800 border-r flex flex-col">
        <div className="h-16 flex items-center px-6 border-b font-bold text-primary">
          샘플의원 관리자
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/admin");
            return (
              <Link key={item.name} href={item.href}>
                <div className={`flex items-center px-3 py-2 text-sm font-medium rounded-md cursor-pointer ${
                  isActive ? "bg-primary/10 text-primary" : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}>
                  <item.icon className={`mr-3 h-5 w-5 ${isActive ? "text-primary" : "text-gray-400"}`} />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{user.username}님</span>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="로그아웃">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white dark:bg-gray-800 border-b flex items-center px-8 shadow-sm z-10">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            {navigation.find(n => location === n.href || (location.startsWith(n.href) && n.href !== "/admin"))?.name || "관리자"}
          </h2>
        </header>
        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
