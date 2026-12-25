import { useState } from "react";
import { useParams } from "wouter";
import { useGetPatient, useUpdatePatient, useCreateAppointment, getGetPatientQueryKey, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Edit2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function PatientDetail() {
  const { id } = useParams();
  const patientId = Number(id);
  const { data, isLoading } = useGetPatient(patientId);
  
  const updatePatient = useUpdatePatient();
  const createAppointment = useCreateAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);

  const [editFormData, setEditFormData] = useState({
    name: "", phone: "", birthDate: "", gender: "남", memo: ""
  });

  const [aptFormData, setAptFormData] = useState({
    appointmentDatetime: "", treatmentType: "일반진료", doctorName: "김원장", status: "예약확정", memo: ""
  });

  if (isLoading) return <div className="p-8">로딩 중...</div>;
  if (!data) return <div className="p-8 text-red-500">환자 정보를 찾을 수 없습니다.</div>;

  const { patient, appointments, messageLogs, recommendedContents } = data;

  const openEditDialog = () => {
    setEditFormData({
      name: patient.name,
      phone: patient.phone,
      birthDate: patient.birthDate,
      gender: patient.gender,
      memo: patient.memo || ""
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePatient.mutate({ id: patient.id, data: editFormData }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(patient.id) });
        toast({ title: "환자 정보가 수정되었습니다." });
      }
    });
  };

  const handleAptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAppointment.mutate({ 
      data: {
        ...aptFormData,
        patientId,
        appointmentDatetime: new Date(aptFormData.appointmentDatetime).toISOString()
      }
    }, {
      onSuccess: () => {
        setIsAppointmentDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(patient.id) });
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        setAptFormData({ ...aptFormData, appointmentDatetime: "", memo: "" });
        toast({ title: "예약이 등록되었습니다." });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">{patient.name} 환자 상세정보</h1>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={openEditDialog}>
            <Edit2 className="w-4 h-4 mr-2" /> 환자 정보 수정
          </Button>
          <Button onClick={() => setIsAppointmentDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> 새 예약 등록
          </Button>
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>환자 정보 수정</DialogTitle></DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">이름</label>
                <Input value={editFormData.name} onChange={e => setEditFormData({...editFormData, name: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">성별</label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.gender} onChange={e => setEditFormData({...editFormData, gender: e.target.value})}>
                  <option value="남">남성</option>
                  <option value="여">여성</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">연락처</label>
                <Input value={editFormData.phone} onChange={e => setEditFormData({...editFormData, phone: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">생년월일</label>
                <Input type="date" value={editFormData.birthDate} onChange={e => setEditFormData({...editFormData, birthDate: e.target.value})} required />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">메모</label>
              <Input value={editFormData.memo} onChange={e => setEditFormData({...editFormData, memo: e.target.value})} />
            </div>
            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={updatePatient.isPending}>수정하기</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAppointmentDialogOpen} onOpenChange={setIsAppointmentDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>새 예약 등록</DialogTitle></DialogHeader>
          <form onSubmit={handleAptSubmit} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">예약 일시</label>
                <Input type="datetime-local" value={aptFormData.appointmentDatetime} onChange={e => setAptFormData({...aptFormData, appointmentDatetime: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">진료 유형</label>
                <Input value={aptFormData.treatmentType} onChange={e => setAptFormData({...aptFormData, treatmentType: e.target.value})} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">담당 의사</label>
                <Input value={aptFormData.doctorName} onChange={e => setAptFormData({...aptFormData, doctorName: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">상태</label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={aptFormData.status} onChange={e => setAptFormData({...aptFormData, status: e.target.value})}>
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
              <Input value={aptFormData.memo} onChange={e => setAptFormData({...aptFormData, memo: e.target.value})} />
            </div>
            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={createAppointment.isPending}>등록하기</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">기본 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm text-muted-foreground">연락처</div>
              <div className="font-medium">{patient.phone}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">생년월일 (성별)</div>
              <div className="font-medium">{patient.birthDate} ({patient.gender})</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">관심 질환</div>
              <div className="flex gap-1 flex-wrap">
                {patient.diseaseTags.length > 0 ? patient.diseaseTags.map(tag => (
                  <Badge key={tag} variant="secondary">{tag}</Badge>
                )) : <span className="text-sm text-muted-foreground">등록된 태그 없음</span>}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">메모</div>
              <div className="bg-muted/50 p-3 rounded-md text-sm mt-1 min-h-[80px]">
                {patient.memo || "메모가 없습니다."}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">활동 이력</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="appointments">
              <TabsList className="mb-4">
                <TabsTrigger value="appointments">예약 내역 ({appointments.length})</TabsTrigger>
                <TabsTrigger value="messages">메시지 발송 이력 ({messageLogs.length})</TabsTrigger>
                <TabsTrigger value="contents">추천 콘텐츠 ({recommendedContents.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="appointments">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>예약일시</TableHead>
                      <TableHead>진료유형</TableHead>
                      <TableHead>담당의사</TableHead>
                      <TableHead>상태</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.length === 0 ? (
                      <TableRow><TableCell colSpan={4} className="text-center py-4">예약 내역이 없습니다.</TableCell></TableRow>
                    ) : appointments.map(apt => (
                      <TableRow key={apt.id}>
                        <TableCell>{new Date(apt.appointmentDatetime).toLocaleString()}</TableCell>
                        <TableCell>{apt.treatmentType}</TableCell>
                        <TableCell>{apt.doctorName}</TableCell>
                        <TableCell><Badge variant="outline">{apt.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="messages">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>발송일시</TableHead>
                      <TableHead>유형</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead>내용</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {messageLogs.length === 0 ? (
                      <TableRow><TableCell colSpan={4} className="text-center py-4">메시지 이력이 없습니다.</TableCell></TableRow>
                    ) : messageLogs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell>{log.sentAt ? new Date(log.sentAt).toLocaleString() : '-'}</TableCell>
                        <TableCell><Badge>{log.messageType}</Badge></TableCell>
                        <TableCell>{log.status}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={log.content}>{log.content}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="contents">
                <div className="grid grid-cols-2 gap-4">
                  {recommendedContents.length === 0 ? (
                    <div className="col-span-2 text-center py-4 text-muted-foreground">추천된 콘텐츠가 없습니다.</div>
                  ) : recommendedContents.map(content => (
                    <Card key={content.id} className="bg-muted/30">
                      <CardContent className="p-4">
                        <div className="text-xs text-primary font-medium mb-1">{content.category}</div>
                        <div className="font-semibold mb-2">{content.title}</div>
                        <Badge variant="secondary" className="text-xs">{content.contentType}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
