import { useState } from "react";
import { useListMessageTemplates, useCreateMessageTemplate, useUpdateMessageTemplate, useDeleteMessageTemplate, getListMessageTemplatesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { MessageTemplate } from "@workspace/api-client-react";

export function Templates() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplate | null>(null);

  const { data: templates, isLoading } = useListMessageTemplates();
  const createTemplate = useCreateMessageTemplate();
  const updateTemplate = useUpdateMessageTemplate();
  const deleteTemplate = useDeleteMessageTemplate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    templateName: "", messageType: "예약안내", channel: "카카오 알림톡", content: "", isActive: true
  });
  
  const [editFormData, setEditFormData] = useState({
    templateName: "", messageType: "", channel: "", content: "", isActive: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTemplate.mutate({ data: formData }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListMessageTemplatesQueryKey() });
        setFormData({ templateName: "", messageType: "예약안내", channel: "카카오 알림톡", content: "", isActive: true });
        toast({ title: "템플릿이 등록되었습니다." });
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;
    updateTemplate.mutate({ id: selectedTemplate.id, data: editFormData }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListMessageTemplatesQueryKey() });
        toast({ title: "템플릿이 수정되었습니다." });
      }
    });
  };

  const handleDelete = () => {
    if (!selectedTemplate) return;
    deleteTemplate.mutate({ id: selectedTemplate.id }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListMessageTemplatesQueryKey() });
        toast({ title: "템플릿이 삭제되었습니다." });
      }
    });
  };

  const openEditDialog = (template: MessageTemplate) => {
    setSelectedTemplate(template);
    setEditFormData({
      templateName: template.templateName,
      messageType: template.messageType,
      channel: template.channel,
      content: template.content,
      isActive: template.isActive
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (template: MessageTemplate) => {
    setSelectedTemplate(template);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">메시지 템플릿</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> 템플릿 등록</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>새 메시지 템플릿 등록</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">템플릿명</label>
                <Input value={formData.templateName} onChange={e => setFormData({...formData, templateName: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">메시지 유형</label>
                  <Input value={formData.messageType} onChange={e => setFormData({...formData, messageType: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">발송 채널</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.channel} onChange={e => setFormData({...formData, channel: e.target.value})}>
                    <option value="카카오 알림톡">카카오 알림톡</option>
                    <option value="SMS">SMS</option>
                    <option value="푸시알림">푸시알림</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">내용</label>
                <div className="text-xs text-muted-foreground mb-2">사용 가능 변수: {'{환자명}'} {'{예약일시}'} {'{진료유형}'} {'{병원명}'} {'{병원전화번호}'} {'{병원주소}'}</div>
                <Textarea className="min-h-[150px]" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} required />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={createTemplate.isPending}>등록하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>템플릿 수정</DialogTitle></DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">템플릿명</label>
                <Input value={editFormData.templateName} onChange={e => setEditFormData({...editFormData, templateName: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">메시지 유형</label>
                  <Input value={editFormData.messageType} onChange={e => setEditFormData({...editFormData, messageType: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">발송 채널</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.channel} onChange={e => setEditFormData({...editFormData, channel: e.target.value})}>
                    <option value="카카오 알림톡">카카오 알림톡</option>
                    <option value="SMS">SMS</option>
                    <option value="푸시알림">푸시알림</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">내용</label>
                <Textarea className="min-h-[150px]" value={editFormData.content} onChange={e => setEditFormData({...editFormData, content: e.target.value})} required />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={updateTemplate.isPending}>수정하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>템플릿 삭제</AlertDialogTitle>
              <AlertDialogDescription>정말로 이 템플릿을 삭제하시겠습니까?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>템플릿명</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>채널</TableHead>
              <TableHead>상태</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">로딩 중...</TableCell></TableRow>
            ) : templates?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">등록된 템플릿이 없습니다.</TableCell></TableRow>
            ) : (
              templates?.map(template => (
                <TableRow key={template.id}>
                  <TableCell className="font-medium">{template.templateName}</TableCell>
                  <TableCell>{template.messageType}</TableCell>
                  <TableCell><Badge variant="outline">{template.channel}</Badge></TableCell>
                  <TableCell><Badge variant={template.isActive ? "default" : "secondary"}>{template.isActive ? "활성" : "비활성"}</Badge></TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(template)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => openDeleteDialog(template)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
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
