import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListManufacturingOrders, useCreateManufacturingOrder, useUpdateManufacturingOrder, useDeleteManufacturingOrder, getListManufacturingOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export default function ManufacturingPage() {
  const { data: orders, isLoading } = useListManufacturingOrders();
  const [search, setSearch] = useState("");
  const deleteMutation = useDeleteManufacturingOrder();
  const updateMutation = useUpdateManufacturingOrder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = orders?.filter(o => 
    o.orderNumber.toLowerCase().includes(search.toLowerCase()) || 
    o.productName?.toLowerCase().includes(search.toLowerCase()) ||
    o.customerName?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListManufacturingOrdersQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const handleStatusChange = (id: number, status: string) => {
    updateMutation.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturingOrdersQueryKey() });
        toast({ title: "상태 변경 완료" });
      }
    });
  };

  const getStatusColor = (status?: string | null) => {
    switch(status) {
      case '처방 확정': return 'bg-gray-100 text-gray-800';
      case '원료 칭량': return 'bg-blue-100 text-blue-800';
      case '수상 조제': case '유상 조제': case '유화/혼합': case '냉각/안정화': return 'bg-orange-100 text-orange-800';
      case '충전': case '포장': return 'bg-purple-100 text-purple-800';
      case '품질 검사': return 'bg-yellow-100 text-yellow-800';
      case '출고': return 'bg-primary/20 text-primary-foreground';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const statuses = ['처방 확정', '원료 칭량', '수상 조제', '유상 조제', '유화/혼합', '냉각/안정화', '충전', '포장', '품질 검사', '출고'];

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">제조 공정 관리</h2>
          <p className="text-muted-foreground mt-1 text-sm">ERP 시스템과 연동된 제조 공정 현황 모니터링</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="주문번호, 제품명 검색" 
              className="pl-9" 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <OrderDialog />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {['처방 확정', '제조 중', '품질 검사', '출고'].map((stage, i) => (
          <Card key={stage} className="border-none shadow-sm bg-card">
            <CardContent className="p-4 flex flex-col items-center justify-center">
              <span className="text-2xl font-serif text-primary font-bold">
                {orders?.filter(o => {
                  if (stage === '제조 중') return o.status?.includes('조제') || o.status?.includes('혼합') || o.status?.includes('안정화') || o.status?.includes('칭량') || o.status?.includes('충전') || o.status?.includes('포장');
                  return o.status === stage;
                }).length || 0}
              </span>
              <span className="text-sm text-muted-foreground mt-1">{stage}</span>
            </CardContent>
          </Card>
        ))}
        <Card className="border-none shadow-sm bg-card">
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <span className="text-2xl font-serif text-primary font-bold">{orders?.length || 0}</span>
            <span className="text-sm text-muted-foreground mt-1">총 주문</span>
          </CardContent>
        </Card>
      </div>

      <div className="border rounded-xl bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>주문번호</TableHead>
              <TableHead>제품/고객명</TableHead>
              <TableHead>제형/용량</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>일정/담당자</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground"><Skeleton className="h-full w-full" /></TableCell></TableRow>
            ) : filtered?.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground">검색 결과가 없습니다.</TableCell></TableRow>
            ) : (
              filtered?.map((order) => (
                <TableRow key={order.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium font-serif text-sm">{order.orderNumber}</TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{order.productName}</div>
                    <div className="text-xs text-muted-foreground">{order.customerName}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{order.productType}</div>
                    <div className="text-xs text-muted-foreground">{order.productionQuantity}개 ({order.batchSize})</div>
                  </TableCell>
                  <TableCell>
                    <Select value={order.status || ''} onValueChange={(val) => handleStatusChange(order.id, val)}>
                      <SelectTrigger className={`h-8 border-none text-xs w-[120px] ${getStatusColor(order.status)}`}>
                        <SelectValue placeholder="상태" />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm"><Calendar className="h-3 w-3 text-muted-foreground" /> {order.scheduledDate}</div>
                    <div className="text-xs text-muted-foreground">{order.worker}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <OrderDialog order={order} />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(order.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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

function OrderDialog({ order }: { order?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateManufacturingOrder();
  const updateMutation = useUpdateManufacturingOrder();
  
  const isEdit = !!order;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      productName: formData.get("productName"),
      productType: formData.get("productType"),
      batchSize: formData.get("batchSize"),
      productionQuantity: numOrUndefined(formData.get("productionQuantity")),
      worker: formData.get("worker"),
      scheduledDate: formData.get("scheduledDate"),
      status: formData.get("status"),
      memo: formData.get("memo"),
    };

    if (isEdit) {
      updateMutation.mutate({ id: order.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListManufacturingOrdersQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListManufacturingOrdersQueryKey() });
          setOpen(false);
          toast({ title: "생성 완료" });
        }
      });
    }
  };

  const statuses = ['처방 확정', '원료 칭량', '수상 조제', '유상 조제', '유화/혼합', '냉각/안정화', '충전', '포장', '품질 검사', '출고'];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
        ) : (
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> 신규 제조 지시</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '제조 지시 수정' : '신규 제조 지시 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제품명 *</Label>
              <Input name="productName" defaultValue={order?.productName} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제형</Label>
              <Input name="productType" defaultValue={order?.productType} placeholder="ex) 앰플, 크림" />
            </div>
            
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>배치 사이즈</Label>
              <Input name="batchSize" defaultValue={order?.batchSize} placeholder="ex) 100kg" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>생산 수량 (개)</Label>
              <Input type="number" name="productionQuantity" defaultValue={order?.productionQuantity} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>작업자</Label>
              <Input name="worker" defaultValue={order?.worker} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>예정일</Label>
              <Input type="date" name="scheduledDate" defaultValue={order?.scheduledDate?.split('T')[0]} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>상태</Label>
              <Select name="status" defaultValue={order?.status || '처방 확정'}>
                <SelectTrigger><SelectValue placeholder="상태 선택" /></SelectTrigger>
                <SelectContent>
                  {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>비고</Label>
              <Input name="memo" defaultValue={order?.memo} />
            </div>
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button type="submit" className="bg-primary">{isEdit ? '수정' : '등록'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
