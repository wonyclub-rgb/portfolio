import { useState } from "react";
import { Link } from "wouter";
import { useListPatients, useCreatePatient, useUpdatePatient, useDeletePatient, getListPatientsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Patient } from "@workspace/api-client-react";

export function Patients() {
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  
  const { data: patients, isLoading } = useListPatients({ search });
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();
  const deletePatient = useDeletePatient();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    birthDate: "",
    gender: "남",
    memo: "",
    diseaseTags: ""
  });

  const [editFormData, setEditFormData] = useState({
    name: "",
    phone: "",
    birthDate: "",
    gender: "남",
    memo: "",
    diseaseTags: "",
    createdAt: ""
  });

  const parseTags = (value: string) =>
    value.split(",").map(t => t.trim()).filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { diseaseTags, ...rest } = formData;
    createPatient.mutate({ data: { ...rest, diseaseTags: parseTags(diseaseTags) } }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey({ search }) });
        setFormData({ name: "", phone: "", birthDate: "", gender: "남", memo: "", diseaseTags: "" });
        toast({ title: "환자가 등록되었습니다." });
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    const { createdAt, diseaseTags, ...rest } = editFormData;
    const base = { ...rest, diseaseTags: parseTags(diseaseTags) };
    const data = createdAt ? { ...base, createdAt } : base;
    updatePatient.mutate({ id: selectedPatient.id, data }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey({ search }) });
        toast({ title: "환자 정보가 수정되었습니다." });
      }
    });
  };

  const handleDelete = () => {
    if (!selectedPatient) return;
    deletePatient.mutate({ id: selectedPatient.id }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey({ search }) });
        toast({ title: "환자가 삭제되었습니다." });
      }
    });
  };

  const openEditDialog = (patient: Patient) => {
    setSelectedPatient(patient);
    setEditFormData({
      name: patient.name,
      phone: patient.phone,
      birthDate: patient.birthDate,
      gender: patient.gender,
      memo: patient.memo || "",
      diseaseTags: patient.diseaseTags?.join(", ") || "",
      createdAt: patient.createdAt ? patient.createdAt.slice(0, 10) : ""
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">환자 관리</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> 환자 등록</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>새 환자 등록</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">이름</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">성별</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.gender} 
                    onChange={e => setFormData({...formData, gender: e.target.value})}
                  >
                    <option value="남">남성</option>
                    <option value="여">여성</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">연락처</label>
                  <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="010-0000-0000" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">생년월일</label>
                  <Input type="date" value={formData.birthDate} onChange={e => setFormData({...formData, birthDate: e.target.value})} required />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">질환 태그</label>
                <Input value={formData.diseaseTags} onChange={e => setFormData({...formData, diseaseTags: e.target.value})} placeholder="예: 고혈압, 당뇨, 편두통" />
                <p className="text-xs text-muted-foreground">쉼표(,)로 구분해 입력하세요</p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">메모</label>
                <Input value={formData.memo} onChange={e => setFormData({...formData, memo: e.target.value})} />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={createPatient.isPending}>등록하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>환자 정보 수정</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">이름</label>
                  <Input value={editFormData.name} onChange={e => setEditFormData({...editFormData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">성별</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={editFormData.gender} 
                    onChange={e => setEditFormData({...editFormData, gender: e.target.value})}
                  >
                    <option value="남">남성</option>
                    <option value="여">여성</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">연락처</label>
                  <Input value={editFormData.phone} onChange={e => setEditFormData({...editFormData, phone: e.target.value})} placeholder="010-0000-0000" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">생년월일</label>
                  <Input type="date" value={editFormData.birthDate} onChange={e => setEditFormData({...editFormData, birthDate: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">등록일</label>
                  <Input type="date" value={editFormData.createdAt} onChange={e => setEditFormData({...editFormData, createdAt: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">메모</label>
                  <Input value={editFormData.memo} onChange={e => setEditFormData({...editFormData, memo: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">질환 태그</label>
                <Input value={editFormData.diseaseTags} onChange={e => setEditFormData({...editFormData, diseaseTags: e.target.value})} placeholder="예: 고혈압, 당뇨, 편두통" />
                <p className="text-xs text-muted-foreground">쉼표(,)로 구분해 입력하세요</p>
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={updatePatient.isPending}>수정하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>환자 삭제</AlertDialogTitle>
              <AlertDialogDescription>
                정말로 이 환자 정보를 삭제하시겠습니까? 이 작업은 취소할 수 없습니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deletePatient.isPending}>
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="flex items-center space-x-2 max-w-sm mb-4">
        <div className="relative w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="환자명 또는 연락처로 검색..." 
            className="pl-8" 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>연락처</TableHead>
              <TableHead>생년월일</TableHead>
              <TableHead>성별</TableHead>
              <TableHead>질환 태그</TableHead>
              <TableHead>등록일</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">데이터를 불러오는 중입니다...</TableCell>
              </TableRow>
            ) : patients?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">검색 결과가 없습니다.</TableCell>
              </TableRow>
            ) : (
              patients?.map(patient => (
                <TableRow key={patient.id}>
                  <TableCell className="font-medium">{patient.name}</TableCell>
                  <TableCell>{patient.phone}</TableCell>
                  <TableCell>{patient.birthDate}</TableCell>
                  <TableCell>{patient.gender}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {patient.diseaseTags?.map(tag => (
                        <Badge key={tag} variant="secondary" className="font-normal">{tag}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{new Date(patient.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Link href={`/admin/patients/${patient.id}`}>
                      <Button variant="outline" size="sm">상세 보기</Button>
                    </Link>
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(patient)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openDeleteDialog(patient)}>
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
