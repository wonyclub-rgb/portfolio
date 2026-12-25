import { useState } from "react";
import { useParams, Link } from "wouter";
import { useGetMobileHome } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Bell, Calendar as CalendarIcon, ChevronRight, X } from "lucide-react";
import type { HealthContent } from "@workspace/api-client-react";

export function MobileHome() {
  const params = useParams();
  const id = Number(params.id || "1");
  const { data, isLoading } = useGetMobileHome(id);
  const [selectedContent, setSelectedContent] = useState<HealthContent | null>(null);

  if (isLoading) return <div className="p-6 flex items-center justify-center h-full">로딩 중...</div>;
  if (!data) return <div className="p-6">데이터를 불러올 수 없습니다.</div>;

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="bg-primary px-6 pt-12 pb-8 rounded-b-[2rem] text-white shadow-md">
        <div className="text-sm opacity-90 mb-1">샘플의원</div>
        <div className="text-2xl font-bold">{data.patient.name}님, 안녕하세요!</div>
      </div>

      <div className="px-5 -mt-6 space-y-5">
        <Card className="shadow-lg border-none">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-primary font-bold mb-3">
              <CalendarIcon className="h-5 w-5" />
              <span>다음 예약 일정</span>
            </div>
            {data.nextAppointment ? (
              <div>
                <div className="text-xl font-bold mb-1">
                  {new Date(data.nextAppointment.appointmentDatetime).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}
                  {' '}{new Date(data.nextAppointment.appointmentDatetime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-gray-600 font-medium">{data.nextAppointment.treatmentType} | {data.nextAppointment.doctorName}</div>
              </div>
            ) : (
              <div className="text-gray-500 py-2">예정된 진료가 없습니다.</div>
            )}
          </CardContent>
        </Card>

        {data.todayMessage && (
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3 text-blue-900">
            <Bell className="h-5 w-5 shrink-0 mt-0.5 text-blue-500" />
            <div className="text-sm font-medium leading-relaxed">{data.todayMessage}</div>
          </div>
        )}

        <div>
          <div className="flex justify-between items-center mb-3 px-1">
            <h2 className="text-lg font-bold text-gray-800">맞춤 건강정보</h2>
            <Link href={`/m/${id}/contents`} className="text-sm text-primary flex items-center font-medium">
              더보기 <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {data.recentContents.length === 0 ? (
              <div className="col-span-2 text-center py-6 bg-white rounded-xl text-gray-500 text-sm">새로운 추천 건강정보가 없습니다.</div>
            ) : (
              data.recentContents.slice(0, 2).map(content => (
                <Card key={content.id} className="border-none shadow-sm h-full active:scale-95 transition-transform cursor-pointer" onClick={() => setSelectedContent(content)}>
                  <CardContent className="p-4 flex flex-col h-full">
                    <div className="text-xs text-primary font-bold mb-1">{content.category}</div>
                    <div className="font-bold text-gray-800 leading-snug line-clamp-2">{content.title}</div>
                    <div className="mt-auto pt-3 text-xs text-gray-500">{content.contentType}</div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      <Drawer open={!!selectedContent} onOpenChange={(open) => !open && setSelectedContent(null)}>
        <DrawerContent className="max-h-[85vh]">
          <div className="flex justify-between items-center px-4 pt-4 pb-2 border-b">
            <div className="text-primary font-bold text-sm">{selectedContent?.category} &gt; {selectedContent?.contentType}</div>
            <DrawerClose asChild><Button variant="ghost" size="icon"><X className="h-5 w-5" /></Button></DrawerClose>
          </div>
          <DrawerHeader>
            <DrawerTitle className="text-xl leading-snug">{selectedContent?.title}</DrawerTitle>
          </DrawerHeader>
          <div className="p-4 overflow-y-auto whitespace-pre-wrap text-gray-700 leading-relaxed text-sm">
            {selectedContent?.body}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
