import { useState } from "react";
import { useListHealthContents, useCreateHealthContent, useUpdateHealthContent, useDeleteHealthContent, getListHealthContentsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { HealthContent } from "@workspace/api-client-react";

const categories = ["두통", "어지럼증", "목통증", "허리통증", "신경통", "주사치료", "약복용", "기타"];
const contentTypes = ["진료 전 안내", "진료 후 주의사항", "생활관리 가이드", "스트레칭 안내", "약 복용 안내", "정기 건강관리 콘텐츠"];

function toDateInputValue(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function Contents() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<HealthContent | null>(null);

  const { data: contents, isLoading } = useListHealthContents({ search, category: categoryFilter || undefined });
  const createContent = useCreateHealthContent();
  const updateContent = useUpdateHealthContent();
  const deleteContent = useDeleteHealthContent();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title: "", category: categories[0], contentType: contentTypes[0], body: "", diseaseTags: [] as string[], isActive: true, createdAt: ""
  });

  const [editFormData, setEditFormData] = useState({
    title: "", category: "", contentType: "", body: "", diseaseTags: [] as string[], isActive: true, createdAt: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { createdAt, ...rest } = formData;
    createContent.mutate({ data: { ...rest, diseaseTags: [formData.category], ...(createdAt ? { createdAt } : {}) } }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListHealthContentsQueryKey() });
        setFormData({ title: "", category: categories[0], contentType: contentTypes[0], body: "", diseaseTags: [], isActive: true, createdAt: "" });
        toast({ title: "콘텐츠가 등록되었습니다." });
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContent) return;
    const { createdAt, ...rest } = editFormData;
    updateContent.mutate({ id: selectedContent.id, data: { ...rest, diseaseTags: [editFormData.category], ...(createdAt ? { createdAt } : {}) } }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListHealthContentsQueryKey() });
        toast({ title: "콘텐츠가 수정되었습니다." });
      }
    });
  };

  const handleDelete = () => {
    if (!selectedContent) return;
    deleteContent.mutate({ id: selectedContent.id }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: getListHealthContentsQueryKey() });
        toast({ title: "콘텐츠가 삭제되었습니다." });
      }
    });
  };

  const openEditDialog = (content: HealthContent) => {
    setSelectedContent(content);
    setEditFormData({
      title: content.title,
      category: content.category,
      contentType: content.contentType,
      body: content.body,
      diseaseTags: content.diseaseTags || [],
      isActive: content.isActive,
      createdAt: toDateInputValue(content.createdAt)
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (content: HealthContent) => {
    setSelectedContent(content);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">건강정보 콘텐츠</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> 콘텐츠 등록</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>새 콘텐츠 등록</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">제목</label>
                <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">질환 카테고리</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">콘텐츠 유형</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.contentType} onChange={e => setFormData({...formData, contentType: e.target.value})}>
                    {contentTypes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">등록일</label>
                <Input type="date" value={formData.createdAt} onChange={e => setFormData({...formData, createdAt: e.target.value})} />
                <p className="text-xs text-muted-foreground">비워두면 오늘 날짜로 등록됩니다.</p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">본문</label>
                <Textarea className="min-h-[150px]" value={formData.body} onChange={e => setFormData({...formData, body: e.target.value})} required />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={createContent.isPending}>등록하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>콘텐츠 수정</DialogTitle></DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">제목</label>
                <Input value={editFormData.title} onChange={e => setEditFormData({...editFormData, title: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">질환 카테고리</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.category} onChange={e => setEditFormData({...editFormData, category: e.target.value})}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">콘텐츠 유형</label>
                  <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editFormData.contentType} onChange={e => setEditFormData({...editFormData, contentType: e.target.value})}>
                    {contentTypes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">등록일</label>
                <Input type="date" value={editFormData.createdAt} onChange={e => setEditFormData({...editFormData, createdAt: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">본문</label>
                <Textarea className="min-h-[150px]" value={editFormData.body} onChange={e => setEditFormData({...editFormData, body: e.target.value})} required />
              </div>
              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={updateContent.isPending}>수정하기</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>콘텐츠 삭제</AlertDialogTitle>
              <AlertDialogDescription>정말로 이 콘텐츠를 삭제하시겠습니까?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="flex items-center space-x-4 mb-4">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="제목 검색..." className="pl-8" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="flex h-10 w-48 rounded-md border border-input bg-background px-3 py-2 text-sm" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">모든 카테고리</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>제목</TableHead>
              <TableHead>카테고리</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>등록일</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">로딩 중...</TableCell></TableRow>
            ) : contents?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">콘텐츠가 없습니다.</TableCell></TableRow>
            ) : (
              contents?.map(content => (
                <TableRow key={content.id}>
                  <TableCell className="font-medium max-w-[300px] truncate" title={content.title}>{content.title}</TableCell>
                  <TableCell>{content.category}</TableCell>
                  <TableCell><Badge variant="outline">{content.contentType}</Badge></TableCell>
                  <TableCell>{new Date(content.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(content)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="outline" size="sm" onClick={() => openDeleteDialog(content)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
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
