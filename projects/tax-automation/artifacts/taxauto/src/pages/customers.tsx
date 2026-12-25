import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useListCustomers, useCreateCustomer, useDeleteCustomer, useUpdateCustomer } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Building, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

const customerSchema = z.object({
  name: z.string().min(1, "고객사명을 입력해주세요"),
  businessNumber: z.string().min(1, "사업자등록번호를 입력해주세요"),
  ceo: z.string().optional(),
  industry: z.string().optional(),
  manager: z.string().optional(),
  contact: z.string().optional(),
  memo: z.string().optional(),
});

type CustomerForm = z.infer<typeof customerSchema>;

export default function Customers() {
  const { data: customers, isLoading } = useListCustomers();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "", businessNumber: "", ceo: "", industry: "", manager: "", contact: "", memo: ""
    }
  });

  const filteredCustomers = customers?.filter(c => 
    c.name.includes(search) || c.businessNumber.includes(search)
  ) || [];

  const onSubmit = (data: CustomerForm) => {
    if (editingId) {
      updateCustomer.mutate({ id: editingId, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          setIsCreateOpen(false);
          setEditingId(null);
          form.reset();
          toast({ title: "고객사가 수정되었습니다." });
        }
      });
    } else {
      createCustomer.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          setIsCreateOpen(false);
          form.reset();
          toast({ title: "고객사가 등록되었습니다." });
        }
      });
    }
  };

  const openEdit = (customer: any) => {
    setEditingId(customer.id);
    form.reset({
      name: customer.name,
      businessNumber: customer.businessNumber,
      ceo: customer.ceo || "",
      industry: customer.industry || "",
      manager: customer.manager || "",
      contact: customer.contact || "",
      memo: customer.memo || ""
    });
    setIsCreateOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("정말로 이 고객사를 삭제하시겠습니까?")) {
      deleteCustomer.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          toast({ title: "고객사가 삭제되었습니다." });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">고객사 관리</h1>
          <p className="text-slate-500 mt-1">등록된 수임 거래처를 관리합니다.</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) {
            setEditingId(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary shadow-md hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" /> 고객사 등록
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "고객사 수정" : "새 고객사 등록"}</DialogTitle>
              <DialogDescription>
                고객사의 기본 정보를 입력합니다. 사업자등록번호는 필수입니다.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>고객사명 *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="businessNumber" render={({ field }) => (
                    <FormItem><FormLabel>사업자등록번호 *</FormLabel><FormControl><Input placeholder="000-00-00000" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="ceo" render={({ field }) => (
                    <FormItem><FormLabel>대표자명</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="industry" render={({ field }) => (
                    <FormItem><FormLabel>업종</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="manager" render={({ field }) => (
                    <FormItem><FormLabel>담당자</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="contact" render={({ field }) => (
                    <FormItem><FormLabel>연락처</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="memo" render={({ field }) => (
                  <FormItem><FormLabel>메모</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>취소</Button>
                  <Button type="submit" disabled={createCustomer.isPending || updateCustomer.isPending}>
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
            <Input 
              placeholder="고객사명 또는 사업자번호 검색" 
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-slate-500 font-medium">
            총 {filteredCustomers.length}건
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[200px]">고객사명</TableHead>
                <TableHead>사업자번호</TableHead>
                <TableHead>대표자</TableHead>
                <TableHead>업종</TableHead>
                <TableHead>등록일</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">데이터를 불러오는 중입니다...</TableCell>
                </TableRow>
              ) : filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Building2 className="w-12 h-12 mb-3 text-slate-300" />
                      <p className="text-lg font-medium text-slate-600">등록된 고객사가 없습니다.</p>
                      <p className="text-sm">고객사 등록 버튼을 눌러 새 거래처를 추가하세요.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((customer) => (
                  <TableRow key={customer.id} className="hover:bg-slate-50/80 transition-colors cursor-pointer group">
                    <TableCell className="font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Building className="w-4 h-4" />
                        </div>
                        {customer.name}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-slate-600">{customer.businessNumber}</TableCell>
                    <TableCell>{customer.ceo || '-'}</TableCell>
                    <TableCell>
                      {customer.industry ? (
                        <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-200">
                          {customer.industry}
                        </Badge>
                      ) : '-'}
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      {format(new Date(customer.createdAt), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuLabel>관리 옵션</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(customer); }}>
                            <Pencil className="w-4 h-4 mr-2" /> 수정
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(customer.id); }}>
                            <Trash2 className="w-4 h-4 mr-2" /> 삭제
                          </DropdownMenuItem>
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
