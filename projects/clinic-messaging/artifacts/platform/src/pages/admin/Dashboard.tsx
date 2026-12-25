import React from "react";
import { useGetDashboardSummary, useRunDayBeforeReminders, useRunDayOfReminders, useRetryFailedMessages, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Send, RefreshCw, CalendarDays, CheckCircle2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const runDayBefore = useRunDayBeforeReminders();
  const runDayOf = useRunDayOfReminders();
  const retryFailed = useRetryFailedMessages();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });

  const handleAction = (mutation: any, title: string) => {
    mutation.mutate(undefined, {
      onSuccess: (res: any) => {
        toast({ title: title, description: res.message || "작업이 완료되었습니다." });
        invalidate();
      }
    });
  };

  if (isLoading) return <div className="p-8">로딩 중...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">대시보드</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleAction(runDayBefore, "하루 전 알림 생성")} disabled={runDayBefore.isPending}>
            <CalendarDays className="w-4 h-4 mr-2" /> 1일전 생성
          </Button>
          <Button variant="outline" onClick={() => handleAction(runDayOf, "당일 알림 생성")} disabled={runDayOf.isPending}>
            <Send className="w-4 h-4 mr-2" /> 당일 생성
          </Button>
          <Button variant="outline" onClick={() => handleAction(retryFailed, "재처리 시작")} disabled={retryFailed.isPending}>
            <RefreshCw className="w-4 h-4 mr-2" /> 실패 재처리
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">오늘 예약</div>
            <div className="text-3xl font-bold">{summary?.todayCount || 0}<span className="text-lg text-muted-foreground font-normal ml-1">건</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">내일 예약</div>
            <div className="text-3xl font-bold">{summary?.tomorrowCount || 0}<span className="text-lg text-muted-foreground font-normal ml-1">건</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">발송 대기 알림</div>
            <div className="text-3xl font-bold text-orange-600">{summary?.pendingNotificationCount || 0}<span className="text-lg text-muted-foreground font-normal ml-1">건</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-1">발송 성공률</div>
            <div className="text-3xl font-bold text-green-600">{summary?.successRate || 0}<span className="text-lg text-muted-foreground font-normal ml-1">%</span></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">오늘 예약 환자</CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.todayPatients?.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">오늘 예약된 환자가 없습니다.</div>
            ) : (
              <div className="space-y-4">
                {summary?.todayPatients?.slice(0, 5).map((apt: any) => (
                  <div key={apt.id} className="flex justify-between items-center pb-4 border-b last:border-0 last:pb-0">
                    <div>
                      <div className="font-medium">{apt.patientName}</div>
                      <div className="text-sm text-muted-foreground">{new Date(apt.appointmentDatetime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })} | {apt.treatmentType}</div>
                    </div>
                    <Badge variant="outline">{apt.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">최근 발송 이력</CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.recentLogs?.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">최근 발송된 알림이 없습니다.</div>
            ) : (
              <div className="space-y-4">
                {summary?.recentLogs?.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="flex justify-between items-start pb-4 border-b last:border-0 last:pb-0">
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {log.patientName} 
                        {log.status === '성공' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                      </div>
                      <div className="text-sm text-muted-foreground">{log.messageType} | {log.channel}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {log.sentAt ? new Date(log.sentAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }) : '대기 중'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
