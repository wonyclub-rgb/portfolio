import { useState } from "react";
import { useGetAppointmentCalendar, useListAppointments, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  
  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const { data: calendarData, isLoading } = useGetAppointmentCalendar({ month: monthStr });

  // Fetch appointments for selected day
  const { data: dayAppointments, isLoading: isDayLoading } = useListAppointments(
    selectedDay ? { date: selectedDay } : {},
    {
      query: {
        enabled: !!selectedDay,
        queryKey: getListAppointmentsQueryKey(selectedDay ? { date: selectedDay } : {}),
      },
    }
  );

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">예약 캘린더</h1>
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <div className="text-lg font-medium w-32 text-center">
            {currentDate.getFullYear()}년 {currentDate.getMonth() + 1}월
          </div>
          <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-7 gap-px bg-muted rounded-lg overflow-hidden border">
            {['일', '월', '화', '수', '목', '금', '토'].map(day => (
              <div key={day} className="bg-muted/50 p-2 text-center text-sm font-medium">{day}</div>
            ))}
            {blanks.map(blank => (
              <div key={`blank-${blank}`} className="bg-white min-h-[120px] p-2" />
            ))}
            {days.map(day => {
              const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
              const dayData = calendarData?.find(d => d.date === dateStr);
              
              return (
                <div key={day} onClick={() => setSelectedDay(dateStr)} className="bg-white min-h-[120px] p-2 border-t hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="font-medium text-sm mb-2">{day}</div>
                  {dayData && dayData.total > 0 && (
                    <div className="space-y-1 text-xs">
                      {dayData.confirmedCount > 0 && <div className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded truncate">확정: {dayData.confirmedCount}</div>}
                      {dayData.completedCount > 0 && <div className="bg-green-100 text-green-800 px-1.5 py-0.5 rounded truncate">완료: {dayData.completedCount}</div>}
                      {dayData.changedCount > 0 && <div className="bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded truncate">변경: {dayData.changedCount}</div>}
                      {dayData.noshowCount > 0 && <div className="bg-red-100 text-red-800 px-1.5 py-0.5 rounded truncate">노쇼: {dayData.noshowCount}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedDay} 예약 내역</DialogTitle>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            {isDayLoading ? (
              <div className="text-center py-4">로딩 중...</div>
            ) : dayAppointments?.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">이 날짜에는 예약이 없습니다.</div>
            ) : (
              dayAppointments?.map(apt => (
                <div key={apt.id} className="p-4 border rounded-md bg-muted/20">
                  <div className="flex justify-between mb-2">
                    <div className="font-bold">{new Date(apt.appointmentDatetime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</div>
                    <Badge variant="outline">{apt.status}</Badge>
                  </div>
                  <div className="text-sm space-y-1">
                    <div><span className="text-muted-foreground">환자명:</span> {apt.patientName}</div>
                    <div><span className="text-muted-foreground">진료유형:</span> {apt.treatmentType}</div>
                    <div><span className="text-muted-foreground">담당의사:</span> {apt.doctorName}</div>
                    {apt.memo && <div><span className="text-muted-foreground">메모:</span> {apt.memo}</div>}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
