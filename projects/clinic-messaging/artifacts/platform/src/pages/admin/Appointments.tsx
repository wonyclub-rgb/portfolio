import { useState } from "react";
import { useListAppointments, useListPatients, useCreateAppointment, useUpdateAppointment, useDeleteAppointment, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Appointment } from "@workspace/api-client-react";

const WORK_START_HOUR = 9;
const WORK_END_HOUR = 18;

function isWithinWorkingHours(value: string): boolean {
  if (!value) return false;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return false;
  const minutes = d.getHours() * 60 + d.getMinutes();
  return minutes >= WORK_START_HOUR * 60 && minutes <= WORK_END_HOUR * 60;
}

// ISO 문자열을 datetime-local 입력 형식(로컬 시간 기준 YYYY-MM-DDTHH:MM)으로 변환
function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function Appointments() {
  const [dateFilter, setDateFilter] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);

  const { data: appointments, isLoading } = useListAppointments(dateFilter ? { date: dateFilter } : {});
  const { data: patients } = useListPatients();
  
  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const deleteAppointment = useDeleteAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    patientId: "", appointmentDatetime: "", treatmentType: "일반진료", doctorName: "김원장", status: "예약확정", memo: ""
  });

  const [editFormData, setEditFormData] = useState({
    patientId: "", appointmentDatetime: "", treatmentType: "", doctorName: "", status: "", memo: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientId) return;
    if (!isWithinWorkingHours(formData.appointmentDatetime)) {
      toast({ title: "근무시간(09:00~18:00) 내로 예약 시간을 설정해주세요.", variant: "destructive" });
      return;
    }
    createAppointment.mutate({ 
      data: { 
        ...formData, 
        patientId: Number(formData.patientId),
        appointmentDatetime: new Date(formData.appointmentDatetime).toISOString()
      } 
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        setFormData({ ...formData, patientId: "", appointmentDatetime: "", memo: "" });
        toast({ title: "예약이 등록되었습니다." });
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApt || !editFormData.patientId) return;
    if (!isWithinWorkingHours(editFormData.appointmentDatetime)) {
      toast({ title: "근무시간(09:00~18:00) 내로 예약 시간을 설정해주세요.", variant: "destructive" });
      return;
    }
    updateAppointment.mutate({ 
      id: selectedApt.id,
      data: { 
        ...editFormData, 
        patientId: Number(editFormData.patientId),
        appointmentDatetime: new Date(editFormData.appointmentDatetime).toISOString()
      } 
    }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        toast({ title: "예약이 수정되었습니다." });
      }
    });
  };

  const handleDelete = () => {
    if (!selectedApt) return;
    deleteAppointment.mutate({ id: selectedApt.id }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        toast({ title: "예약이 삭제되었습니다." });
      }
    });
  };

  const openEditDialog = (apt: Appointment) => {
    setSelectedApt(apt);
    setEditFormData({
      patientId: apt.patientId.toString(),
      appointmentDatetime: isoToLocalInput(apt.appointmentDatetime),
      treatmentType: apt.treatmentType,
      doctorName: apt.doctorName,
      status: apt.status,
      memo: apt.memo || ""
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (apt: Appointment) => {
    setSelectedApt(apt);
    setIsDeleteDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case '예약확정': return 'bg-blue-100 text-blue-800 border-blue-200';
      case '완료': return 'bg-green-100 text-green-800 border-green-200';
      case '변경': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case '취소': return 'bg-gray-100 text-gray-800 border-gray-200';
      case '노쇼': return 'bg-red-100 text-red-800 border-red-200';
      default: return '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">예약 관리</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> 예약 등록</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>새 예약 등록</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">환자 선택</label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.patientId} onChange={e => setFormData({...formData, patientId: e.target.value})} required>
                  <option value="">환자를 선택하세요</option>
                  {patients?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.phone})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">예약 일시</label>
                  <Input type="datetime-local" step={1800} value={formData.appointmentDatetime} onChange={e => setFormData({...formData, appointmentDatetime: e.target.value})} required />
                  <p className="text-xs text-muted-foreground">근무시간 09:00 ~ 18:00</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">진료 유형</label>
                  <Input value={formData.treatmentType} onChange={e => setFormData({...formData, treatmentType: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">담당 의사</label>
                  <Input value={formData.doctorName} onChange={e => setFormData({...formData, doctorName: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">상태</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                    <option value="예약확정">예약확정</option>
                    <option value="변경">변경</option>
                    <option value="취소">취소</option>
                    <option value="완료">완료</option>
                    <option value="노쇼">노쇼</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">메모</label>
                <Input value={formData.memo} onChange={e => setFormData({...formData, memo: e.target.value})} />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={createAppointment.isPending}>등록하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>예약 정보 수정</DialogTitle></DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">환자 선택</label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.patientId} onChange={e => setEditFormData({...editFormData, patientId: e.target.value})} required>
                  <option value="">환자를 선택하세요</option>
                  {patients?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.phone})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">예약 일시</label>
                  <Input type="datetime-local" step={1800} value={editFormData.appointmentDatetime} onChange={e => setEditFormData({...editFormData, appointmentDatetime: e.target.value})} required />
                  <p className="text-xs text-muted-foreground">근무시간 09:00 ~ 18:00</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">진료 유형</label>
                  <Input value={editFormData.treatmentType} onChange={e => setEditFormData({...editFormData, treatmentType: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">담당 의사</label>
                  <Input value={editFormData.doctorName} onChange={e => setEditFormData({...editFormData, doctorName: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">상태</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.status} onChange={e => setEditFormData({...editFormData, status: e.target.value})}>
                    <option value="예약확정">예약확정</option>
                    <option value="변경">변경</option>
                    <option value="취소">취소</option>
                    <option value="완료">완료</option>
                    <option value="노쇼">노쇼</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">메모</label>
                <Input value={editFormData.memo} onChange={e => setEditFormData({...editFormData, memo: e.target.value})} />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={updateAppointment.isPending}>수정하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>예약 삭제</AlertDialogTitle>
              <AlertDialogDescription>정말로 이 예약을 삭제하시겠습니까?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="flex items-center space-x-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">날짜 필터:</label>
          <Input type="date" className="w-auto" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
          {dateFilter && <Button variant="ghost" size="sm" onClick={() => setDateFilter("")}>초기화</Button>}
        </div>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>예약일시</TableHead>
              <TableHead>환자명</TableHead>
              <TableHead>진료유형</TableHead>
              <TableHead>담당의사</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>메모</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">데이터를 불러오는 중입니다...</TableCell></TableRow>
            ) : appointments?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">예약 내역이 없습니다.</TableCell></TableRow>
            ) : (
              appointments?.map(apt => (
                <TableRow key={apt.id}>
                  <TableCell className="font-medium">{new Date(apt.appointmentDatetime).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })}</TableCell>
                  <TableCell>{apt.patientName}</TableCell>
                  <TableCell>{apt.treatmentType}</TableCell>
                  <TableCell>{apt.doctorName}</TableCell>
                  <TableCell><Badge variant="outline" className={getStatusColor(apt.status)}>{apt.status}</Badge></TableCell>
                  <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{apt.memo}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(apt)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openDeleteDialog(apt)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
