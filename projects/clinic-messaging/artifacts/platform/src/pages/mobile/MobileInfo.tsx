import { useGetMobileInfo } from "@workspace/api-client-react";
import { MapPin, Phone, Clock } from "lucide-react";

export function MobileInfo() {
  const { data: settings, isLoading } = useGetMobileInfo();

  if (isLoading) return <div className="p-6">로딩 중...</div>;
  if (!settings) return <div className="p-6">설정 정보를 찾을 수 없습니다.</div>;

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="bg-white px-6 py-4 border-b sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">병원 안내</h1>
      </div>

      <div className="p-5 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          {/* Placeholder Map Box */}
          <div className="bg-gray-200 h-48 flex items-center justify-center">
            <div className="text-gray-500 flex flex-col items-center">
              <MapPin className="h-8 w-8 mb-2 text-gray-400" />
              <span className="font-medium">지도 영역</span>
            </div>
          </div>
          
          <div className="p-5">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">{settings.hospitalName}</h2>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                <div className="text-gray-700 leading-tight">
                  {settings.hospitalAddress || "주소 정보가 없습니다."}
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                <div className="text-gray-700 leading-tight">
                  {settings.openingHours || "운영시간 정보가 없습니다."}
                </div>
              </div>
            </div>
          </div>
        </div>

        <a 
          href={`tel:${settings.hospitalPhone?.replace(/[^0-9]/g, '')}`}
          className="flex items-center justify-center gap-2 w-full bg-primary text-white font-bold text-lg py-4 rounded-xl shadow-md hover:bg-primary/90 active:scale-[0.98] transition-transform"
        >
          <Phone className="h-5 w-5" />
          <span>전화 상담 연결</span>
        </a>
      </div>
    </div>
  );
}
