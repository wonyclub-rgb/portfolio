import { Link, useLocation } from "wouter";
import { Home, Calendar, FileText, Bell, Info } from "lucide-react";

export function MobileLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const id = location.split("/")[2] || "1";
  const basePath = `/m/${id}`;

  const tabs = [
    { name: "홈", href: basePath, icon: Home },
    { name: "예약 안내", href: `${basePath}/appointments`, icon: Calendar },
    { name: "건강정보", href: `${basePath}/contents`, icon: FileText },
    { name: "알림함", href: `${basePath}/notifications`, icon: Bell },
    { name: "병원 안내", href: `${basePath}/info`, icon: Info },
  ];

  return (
    <div className="flex flex-col min-h-[100dvh] bg-gray-50 max-w-md mx-auto shadow-2xl relative">
      <main className="flex-1 overflow-y-auto pb-20">
        {children}
      </main>
      <nav className="absolute bottom-0 w-full bg-white border-t flex justify-around items-center h-16 pb-safe">
        {tabs.map((tab) => {
          const isActive = location === tab.href;
          return (
            <Link key={tab.name} href={tab.href}>
              <div className={`flex flex-col items-center justify-center w-full h-full cursor-pointer ${isActive ? "text-primary" : "text-gray-400"}`}>
                <tab.icon className="h-6 w-6 mb-1" />
                <span className="text-[10px] font-medium">{tab.name}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
