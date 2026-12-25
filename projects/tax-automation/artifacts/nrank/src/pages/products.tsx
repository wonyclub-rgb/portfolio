import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import {
  useListNrankProducts,
  useListNrankKeywords,
  useCreateNrankProduct,
  useUpdateNrankProduct,
  useDeleteNrankProduct,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Box, ArrowUp, ArrowDown, Minus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";

const PRODUCTS_KEY = ["/api/nrank/products"];

const productSchema = z.object({
  productName: z.string().min(1, "상품명을 입력해주세요"),
  baseKeyword: z.string().min(1, "기준 키워드를 입력해주세요"),
  sellerName: z.string().optional(),
  productUrl: z.string().optional(),
  productCode: z.string().optional(),
  category: z.string().optional(),
  keywordId: z.string().optional(),
  price: z.coerce.number().int().min(0).optional(),
  registeredDate: z.string().optional(),
  memo: z.string().optional(),
});

type ProductForm = z.input<typeof productSchema>;

function RankDelta({ current, previous }: { current: number | null; previous: number | null }) {
  if (current == null) return <span className="text-amber-600 text-sm">순위권외</span>;
  if (previous == null) return <span className="text-indigo-600 text-sm">신규</span>;
  const diff = previous - current;
  if (diff > 0) return <span className="inline-flex items-center text-green-600 text-sm font-medium"><ArrowUp className="w-3 h-3 mr-0.5" />{diff}</span>;
  if (diff < 0) return <span className="inline-flex items-center text-red-600 text-sm font-medium"><ArrowDown className="w-3 h-3 mr-0.5" />{Math.abs(diff)}</span>;
  return <span className="inline-flex items-center text-slate-400 text-sm"><Minus className="w-3 h-3" /></span>;
}

export default function Products() {
  const [, setLocation] = useLocation();
  const { data: keywords } = useListNrankKeywords();
  const [filterKeyword, setFilterKeyword] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: products, isLoading } = useListNrankProducts({
    keywordId: filterKeyword === "all" ? undefined : Number(filterKeyword),
    category: filterCategory === "all" ? undefined : filterCategory,
  });

  const createProduct = useCreateNrankProduct();
  const updateProduct = useUpdateNrankProduct();
  const deleteProduct = useDeleteNrankProduct();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const categories = Array.from(new Set((keywords ?? []).map((k) => k.category).filter(Boolean)));

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      productName: "", baseKeyword: "", sellerName: "", productUrl: "", productCode: "",
      category: "", keywordId: undefined, price: 0, registeredDate: "", memo: "",
    },
  });

  const filtered = products?.filter(
    (p) => p.productName.includes(search) || p.sellerName.includes(search) || p.productCode.includes(search),
  ) ?? [];

  const onSubmit = (data: ProductForm) => {
    const blankToUndef = (v?: string) => (v && v.trim().length > 0 ? v : undefined);
    const payload = {
      productName: data.productName,
      baseKeyword: data.baseKeyword,
      sellerName: blankToUndef(data.sellerName),
      productUrl: blankToUndef(data.productUrl),
      productCode: blankToUndef(data.productCode),
      category: blankToUndef(data.category),
      keywordId: data.keywordId ? Number(data.keywordId) : null,
      price: data.price != null ? Number(data.price) : undefined,
      registeredDate: blankToUndef(data.registeredDate),
      memo: blankToUndef(data.memo),
    };
    const onError = () => toast({ variant: "destructive", title: "저장에 실패했습니다.", description: "입력값을 확인해주세요." });
    const onSuccess = (msg: string) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["/api/nrank/keywords"] });
      queryClient.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/nrank/dashboard") });
      setIsOpen(false);
      setEditingId(null);
      form.reset();
      toast({ title: msg });
    };
    if (editingId) {
      updateProduct.mutate({ id: editingId, data: payload }, { onSuccess: () => onSuccess("상품이 수정되었습니다."), onError });
    } else {
      createProduct.mutate({ data: payload }, { onSuccess: () => onSuccess("상품이 등록되었습니다."), onError });
    }
  };

  const openEdit = (p: NonNullable<typeof products>[number]) => {
    setEditingId(p.id);
    form.reset({
      productName: p.productName,
      baseKeyword: p.baseKeyword,
      sellerName: p.sellerName,
      productUrl: p.productUrl,
      productCode: p.productCode,
      category: p.category,
      keywordId: p.keywordId != null ? String(p.keywordId) : undefined,
      price: p.price,
      registeredDate: p.registeredDate,
      memo: p.memo,
    });
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("이 상품과 추적 기록이 삭제됩니다. 계속하시겠습니까?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
          queryClient.invalidateQueries({ queryKey: ["/api/nrank/keywords"] });
          queryClient.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/nrank/dashboard") });
          toast({ title: "상품이 삭제되었습니다." });
        },
        onError: () => toast({ variant: "destructive", title: "삭제에 실패했습니다." }),
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">상품 관리</h1>
          <p className="text-slate-500 mt-1">키워드별로 순위를 추적할 상품을 등록합니다.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) { setEditingId(null); form.reset(); }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary shadow-md hover:bg-primary/90"><Plus className="w-4 h-4 mr-2" /> 상품 등록</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "상품 수정" : "새 상품 등록"}</DialogTitle>
              <DialogDescription>추적할 상품 정보와 기준 키워드를 입력합니다.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="productName" render={({ field }) => (
                    <FormItem><FormLabel>상품명 *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="sellerName" render={({ field }) => (
                    <FormItem><FormLabel>판매처</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="keywordId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>연결 키워드</FormLabel>
                      <Select value={field.value} onValueChange={(v) => {
                        field.onChange(v);
                        const kw = keywords?.find((k) => String(k.id) === v);
                        if (kw) {
                          form.setValue("baseKeyword", kw.keyword);
                          if (kw.category) form.setValue("category", kw.category);
                        }
                      }}>
                        <FormControl><SelectTrigger><SelectValue placeholder="키워드 선택" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {keywords?.map((k) => <SelectItem key={k.id} value={String(k.id)}>{k.keyword}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="baseKeyword" render={({ field }) => (
                    <FormItem><FormLabel>기준 키워드 *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem><FormLabel>카테고리</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="productCode" render={({ field }) => (
                    <FormItem><FormLabel>상품코드</FormLabel><FormControl><Input placeholder="예: NV1001" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="price" render={({ field }) => (
                    <FormItem><FormLabel>가격(원)</FormLabel><FormControl><Input type="number" min={0} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="registeredDate" render={({ field }) => (
                    <FormItem><FormLabel>등록일</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="productUrl" render={({ field }) => (
                  <FormItem><FormLabel>상품 URL</FormLabel><FormControl><Input placeholder="https://shopping.naver.com/..." {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="memo" render={({ field }) => (
                  <FormItem><FormLabel>메모</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>취소</Button>
                  <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending}>{editingId ? "수정하기" : "등록하기"}</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="상품명 / 판매처 / 코드 검색" className="pl-9 bg-white" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={filterKeyword} onValueChange={setFilterKeyword}>
              <SelectTrigger className="w-40 bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 키워드</SelectItem>
                {keywords?.map((k) => <SelectItem key={k.id} value={String(k.id)}>{k.keyword}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-36 bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 카테고리</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm text-slate-500 font-medium">총 {filtered.length}건</div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[280px]">상품명</TableHead>
                <TableHead>키워드</TableHead>
                <TableHead className="text-center">현재 순위</TableHead>
                <TableHead className="text-center">변동</TableHead>
                <TableHead className="text-center">상태</TableHead>
                <TableHead className="text-right">가격</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-slate-500">데이터를 불러오는 중입니다...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12">
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <Box className="w-12 h-12 mb-3 text-slate-300" />
                    <p className="text-lg font-medium text-slate-600">등록된 상품이 없습니다.</p>
                    <p className="text-sm">상품 등록 버튼을 눌러 추적을 시작하세요.</p>
                  </div>
                </TableCell></TableRow>
              ) : (
                filtered.map((p) => (
                  <TableRow key={p.id} className="hover:bg-slate-50/80 transition-colors group cursor-pointer" onClick={() => setLocation(`/products/${p.id}`)}>
                    <TableCell className="font-semibold text-slate-900">
                      <div className="flex flex-col">
                        <span className="flex items-center gap-1">{p.productName}{p.productUrl && <ExternalLink className="w-3 h-3 text-slate-400" />}</span>
                        <span className="text-xs font-normal text-slate-400">{p.sellerName || "-"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-600">{p.baseKeyword}</TableCell>
                    <TableCell className="text-center font-mono font-semibold text-slate-900">{p.currentRank != null ? `${p.currentRank}위` : "-"}</TableCell>
                    <TableCell className="text-center"><RankDelta current={p.currentRank} previous={p.previousRank} /></TableCell>
                    <TableCell className="text-center"><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="text-right font-mono text-slate-700">{p.price.toLocaleString()}원</TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuLabel>관리 옵션</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setLocation(`/products/${p.id}`)}>상세 보기</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(p)}><Pencil className="w-4 h-4 mr-2" /> 수정</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="w-4 h-4 mr-2" /> 삭제</DropdownMenuItem>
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
