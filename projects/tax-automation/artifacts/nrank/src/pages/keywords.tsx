import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useListNrankKeywords,
  useCreateNrankKeyword,
  useUpdateNrankKeyword,
  useDeleteNrankKeyword,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

const KEYWORDS_KEY = ["/api/nrank/keywords"];

const CYCLES = ["매일", "주 3회", "주 1회", "월 1회"];

const keywordSchema = z.object({
  keyword: z.string().min(1, "키워드를 입력해주세요"),
  category: z.string().optional(),
  targetRank: z.coerce.number().int().min(1, "1 이상의 숫자를 입력해주세요"),
  trackingCycle: z.string().optional(),
  memo: z.string().optional(),
});

type KeywordForm = z.input<typeof keywordSchema>;

export default function Keywords() {
  const { data: keywords, isLoading } = useListNrankKeywords();
  const createKeyword = useCreateNrankKeyword();
  const updateKeyword = useUpdateNrankKeyword();
  const deleteKeyword = useDeleteNrankKeyword();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<KeywordForm>({
    resolver: zodResolver(keywordSchema),
    defaultValues: { keyword: "", category: "", targetRank: 10, trackingCycle: "매일", memo: "" },
  });

  const filtered = keywords?.filter(
    (k) => k.keyword.includes(search) || k.category.includes(search),
  ) ?? [];

  const onSubmit = (data: KeywordForm) => {
    const payload = { ...data, targetRank: Number(data.targetRank) };
    const onError = () => toast({ variant: "destructive", title: "저장에 실패했습니다.", description: "입력값을 확인해주세요." });
    const onSuccess = (msg: string) => {
      queryClient.invalidateQueries({ queryKey: KEYWORDS_KEY });
      queryClient.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/nrank/dashboard") });
      setIsOpen(false);
      setEditingId(null);
      form.reset();
      toast({ title: msg });
    };
    if (editingId) {
      updateKeyword.mutate({ id: editingId, data: payload }, { onSuccess: () => onSuccess("키워드가 수정되었습니다."), onError });
    } else {
      createKeyword.mutate({ data: payload }, { onSuccess: () => onSuccess("키워드가 등록되었습니다."), onError });
    }
  };

  const openEdit = (k: NonNullable<typeof keywords>[number]) => {
    setEditingId(k.id);
    form.reset({
      keyword: k.keyword,
      category: k.category,
      targetRank: k.targetRank,
      trackingCycle: k.trackingCycle,
      memo: k.memo,
    });
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("이 키워드와 관련된 추적 정보가 삭제됩니다. 계속하시겠습니까?")) {
      deleteKeyword.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: KEYWORDS_KEY });
          queryClient.invalidateQueries({ queryKey: ["/api/nrank/products"] });
          queryClient.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/nrank/dashboard") });
          toast({ title: "키워드가 삭제되었습니다." });
        },
        onError: () => toast({ variant: "destructive", title: "삭제에 실패했습니다." }),
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">키워드 관리</h1>
          <p className="text-slate-500 mt-1">추적할 네이버 쇼핑 검색 키워드를 등록하고 목표 순위를 설정합니다.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) { setEditingId(null); form.reset(); }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary shadow-md hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" /> 키워드 등록
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "키워드 수정" : "새 키워드 등록"}</DialogTitle>
              <DialogDescription>네이버 쇼핑에서 추적할 검색어와 목표 노출 순위를 입력합니다.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
                <FormField control={form.control} name="keyword" render={({ field }) => (
                  <FormItem><FormLabel>검색 키워드 *</FormLabel><FormControl><Input placeholder="예: 무선이어폰" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem><FormLabel>카테고리</FormLabel><FormControl><Input placeholder="예: 전자기기" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="targetRank" render={({ field }) => (
                    <FormItem><FormLabel>목표 순위</FormLabel><FormControl><Input type="number" min={1} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="trackingCycle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>추적 주기</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl><SelectTrigger><SelectValue placeholder="주기 선택" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {CYCLES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="memo" render={({ field }) => (
                  <FormItem><FormLabel>메모</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>취소</Button>
                  <Button type="submit" disabled={createKeyword.isPending || updateKeyword.isPending}>
                    {editingId ? "수정하기" : "등록하기"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="키워드 또는 카테고리 검색" className="pl-9 bg-white" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="text-sm text-slate-500 font-medium">총 {filtered.length}건</div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[220px]">키워드</TableHead>
                <TableHead>카테고리</TableHead>
                <TableHead className="text-center">목표 순위</TableHead>
                <TableHead className="text-center">추적 주기</TableHead>
                <TableHead className="text-center">상품 수</TableHead>
                <TableHead>등록일</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-slate-500">데이터를 불러오는 중입니다...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12">
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <KeyRound className="w-12 h-12 mb-3 text-slate-300" />
                    <p className="text-lg font-medium text-slate-600">등록된 키워드가 없습니다.</p>
                    <p className="text-sm">키워드 등록 버튼을 눌러 추적을 시작하세요.</p>
                  </div>
                </TableCell></TableRow>
              ) : (
                filtered.map((k) => (
                  <TableRow key={k.id} className="hover:bg-slate-50/80 transition-colors group">
                    <TableCell className="font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        {k.keyword}
                      </div>
                    </TableCell>
                    <TableCell>{k.category ? <Badge variant="secondary" className="bg-slate-100 text-slate-700">{k.category}</Badge> : "-"}</TableCell>
                    <TableCell className="text-center font-mono font-semibold text-blue-600">{k.targetRank}위</TableCell>
                    <TableCell className="text-center text-slate-600">{k.trackingCycle || "-"}</TableCell>
                    <TableCell className="text-center font-medium">{k.productCount}</TableCell>
                    <TableCell className="text-slate-500 text-sm">{format(new Date(k.createdAt), "yyyy-MM-dd")}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuLabel>관리 옵션</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openEdit(k)}><Pencil className="w-4 h-4 mr-2" /> 수정</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(k.id)}><Trash2 className="w-4 h-4 mr-2" /> 삭제</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
