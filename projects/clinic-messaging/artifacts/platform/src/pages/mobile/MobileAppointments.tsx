import { useParams } from "wouter";
import { useGetMobileAppointments, useGetMobileInfo } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarIcon, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MobileAppointments() {
  const params = useParams();
  const id = Number(params.id || "1");
  const { data: appointments, isLoading } = useGetMobileAppointments(id);
  const { data: settings } = useGetMobileInfo();

  if (isLoading) return <div className="p-6">로딩 중...</div>;

  const hospitalPhone = settings?.hospitalPhone || "031-123-4567";

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="bg-white px-6 py-4 border-b sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">나의 예약 안내</h1>
      </div>

      <div className="p-5 space-y-4">
        {appointments?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CalendarIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
            <p className="font-medium text-lg">예약 내역이 없습니다</p>
          </div>
        ) : (
          appointments?.map(apt => {
            const isUpcoming = ['예약확정', '변경'].includes(apt.status);
            const date = new Date(apt.appointmentDatetime);
            
            return (
              <Card key={apt.id} className={`border-none shadow-sm overflow-hidden ${!isUpcoming ? 'opacity-70' : ''}`}>
                <div className={`h-2 ${isUpcoming ? 'bg-primary' : 'bg-gray-300'}`} />
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="text-sm font-bold text-gray-500 mb-1">{apt.treatmentType} | {apt.doctorName}</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}
                        <br />
                        {date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      isUpcoming ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {apt.status}
                    </div>
                  </div>
                  
                  {isUpcoming && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span>{settings?.hospitalName || "샘플의원"} ({settings?.hospitalAddress || "서울 샘플구 중앙대로"})</span>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <a href={`tel:${hospitalPhone.replace(/[^0-9]/g, '')}`} className="w-full">
                          <Button className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100" variant="secondary">
                            <Phone className="w-4 h-4 mr-2" /> 병원 전화하기
                          </Button>
                        </a>
                      </div>
                      <p className="text-xs text-center text-gray-400 mt-2">예약 변경/취소는 병원으로 연락해 주세요.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  );
}
