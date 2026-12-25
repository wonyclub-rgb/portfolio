import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, HeartPulse, LayoutDashboard } from "lucide-react";

export function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <header className="container mx-auto px-6 py-8 flex justify-between items-center">
        <div className="text-2xl font-bold text-primary">샘플의원</div>
        <div className="flex gap-4">
          <Link href="/login">
            <Button variant="ghost">관리자 로그인</Button>
          </Link>
        </div>
      </header>

      <main>
        <section className="py-20 bg-blue-50/50">
          <div className="container mx-auto px-6 text-center">
            <h1 className="text-5xl font-extrabold text-gray-900 mb-6 tracking-tight">
              환자와 병원을 연결하는<br className="hidden md:block" /> 스마트한 커뮤니케이션
            </h1>
            <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              예약 리마인드 자동화와 환자 맞춤형 건강정보 제공으로<br /> 
              병원 운영 효율과 환자 만족도를 높이는 플랫폼
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8">관리자 데모로 이동</Button>
              </Link>
              <Link href="/m">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8 bg-white border-blue-200 text-blue-800 hover:bg-blue-50">환자 모바일 데모로 이동</Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-24 container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-16">주요 기능</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="text-center pb-2">
                <div className="mx-auto bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-blue-600">
                  <Bell className="w-8 h-8" />
                </div>
                <CardTitle className="text-xl">예약 리마인드 자동 발송</CardTitle>
              </CardHeader>
              <CardContent className="text-center text-gray-600">
                <p>하루 전, 당일 등 설정된 시간에 맞춰 카카오 알림톡, SMS로 예약 안내를 자동 발송하여 노쇼를 방지합니다.</p>
              </CardContent>
            </Card>
            
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="text-center pb-2">
                <div className="mx-auto bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-green-600">
                  <HeartPulse className="w-8 h-8" />
                </div>
                <CardTitle className="text-xl">맞춤형 건강정보 제공</CardTitle>
              </CardHeader>
              <CardContent className="text-center text-gray-600">
                <p>환자의 질환과 진료 유형에 맞는 스트레칭, 생활 관리 가이드 등 건강 콘텐츠를 큐레이션하여 제공합니다.</p>
              </CardContent>
            </Card>
            
            <Card className="border-none shadow-lg bg-white">
              <CardHeader className="text-center pb-2">
                <div className="mx-auto bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-purple-600">
                  <LayoutDashboard className="w-8 h-8" />
                </div>
                <CardTitle className="text-xl">통합 관리자 페이지</CardTitle>
              </CardHeader>
              <CardContent className="text-center text-gray-600">
                <p>환자, 예약, 알림 발송 이력, 콘텐츠 등을 한 곳에서 직관적으로 관리할 수 있는 강력한 대시보드를 제공합니다.</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
