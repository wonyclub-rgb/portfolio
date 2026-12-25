import { useParams } from "wouter";
import { useGetMobileNotifications } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Bell } from "lucide-react";

export function MobileNotifications() {
  const params = useParams();
  const id = Number(params.id || "1");
  const { data: logs, isLoading } = useGetMobileNotifications(id);

  if (isLoading) return <div className="p-6">로딩 중...</div>;

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="bg-white px-6 py-4 border-b sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">알림함</h1>
      </div>

      <div className="p-0">
        {logs?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Bell className="mx-auto h-12 w-12 text-gray-300 mb-3" />
            <p className="font-medium text-lg">새로운 알림이 없습니다</p>
          </div>
        ) : (
          <div className="divide-y border-b bg-white">
            {logs?.map(log => (
              <div key={log.id} className={`p-5 ${!log.isRead ? 'bg-blue-50/30' : ''}`}>
                <div className="flex gap-4">
                  <div className="shrink-0 mt-1">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${!log.isRead ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                      <Bell className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-bold text-gray-500">{log.messageType}</span>
                      <span className="text-xs text-gray-400">
                        {log.sentAt ? new Date(log.sentAt).toLocaleDateString('ko-KR') : '대기 중'}
                      </span>
                    </div>
                    <div className="text-gray-900 leading-relaxed whitespace-pre-wrap text-[15px]">
                      {log.content}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
