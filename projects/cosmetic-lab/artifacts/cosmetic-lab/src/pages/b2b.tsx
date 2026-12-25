import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListB2bClients, useCreateB2bClient, useUpdateB2bClient, useDeleteB2bClient, getListB2bClientsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Building, Mail, Phone, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function B2bPage() {
  const { data: clients, isLoading } = useListB2bClients();
  const [search, setSearch] = useState("");
  const deleteMutation = useDeleteB2bClient();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = clients?.filter(c => 
    c.companyName.toLowerCase().includes(search.toLowerCase()) || 
    c.brandConcept?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListB2bClientsQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const getStatusColor = (status?: string | null) => {
    switch(status) {
      case '신규': return 'bg-blue-100 text-blue-800 border-blue-200';
      case '상담중': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case '제안완료': return 'bg-orange-100 text-orange-800 border-orange-200';
      case '계약검토': return 'bg-purple-100 text-purple-800 border-purple-200';
      case '계약완료': return 'bg-primary/20 text-primary-foreground border-primary/30';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">B2B 브랜드/OEM 관리</h2>
          <p className="text-muted-foreground mt-1 text-sm">브랜드 고객사의 화장품 개발 의뢰 및 제안 관리</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="회사명, 컨셉 검색" 
              className="pl-9" 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <B2bDialog />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          [1,2,3].map(i => <Skeleton key={i} className="h-[380px] rounded-xl" />)
        ) : filtered?.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground bg-card border border-dashed rounded-xl">
            검색 결과가 없습니다.
          </div>
        ) : (
          filtered?.map((client) => (
            <Card key={client.id} className="border border-border/50 shadow-sm flex flex-col bg-card overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-primary/80 to-secondary/80"></div>
              <CardHeader className="pb-3 border-b border-border/50 bg-muted/10 relative">
                <div className="absolute top-4 right-4 flex gap-1">
                  <B2bDialog client={client} />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(client.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Badge variant="outline" className={`${getStatusColor(client.consultationStatus)} mb-2 w-fit`}>
                  {client.consultationStatus || '상태 없음'}
                </Badge>
                <CardTitle className="font-serif text-xl flex items-center gap-2">
                  <Building className="h-5 w-5 text-primary opacity-70" />
                  {client.companyName}
                </CardTitle>
                <div className="text-sm text-muted-foreground mt-1 flex flex-col gap-1">
                  {client.managerName && <span>담당: {client.managerName}</span>}
                  <div className="flex items-center gap-2 mt-1">
                    {client.phone && <span className="flex items-center gap-1 text-xs"><Phone className="h-3 w-3" />{client.phone}</span>}
                    {client.email && <span className="flex items-center gap-1 text-xs"><Mail className="h-3 w-3" />{client.email}</span>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pt-4 space-y-4 text-sm">
                <div>
                  <span className="text-muted-foreground block text-xs mb-1">브랜드 컨셉</span>
                  <p className="font-medium bg-muted/50 p-2 rounded text-xs leading-relaxed">{client.brandConcept || '-'}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground block mb-1">타겟 고객</span>
                    <span className="font-medium">{client.targetCustomer || '-'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block mb-1">희망 제형</span>
                    <Badge variant="secondary" className="font-normal">{client.desiredProductType || '-'}</Badge>
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground block text-xs mb-1">주요 기능 요구사항</span>
                  <p className="font-medium text-xs">{client.desiredFunction || '-'}</p>
                </div>
                
                {client.proposedFormula && (
                  <div className="border border-primary/20 bg-primary/5 p-2 rounded">
                    <span className="text-primary font-medium block text-xs mb-1">제안 포뮬러</span>
                    <p className="font-serif text-sm">{client.proposedFormula}</p>
                  </div>
                )}
              </CardContent>
              <CardFooter className="bg-muted/30 pt-4 flex justify-between border-t text-sm">
                <div>
                  <span className="text-muted-foreground text-xs block">예상 수량</span>
                  <span className="font-medium">{client.expectedQuantity?.toLocaleString() || 0}ea</span>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-xs block">예상 견적</span>
                  <span className="font-medium font-serif text-primary">₩{client.estimatedQuote?.toLocaleString() || '-'}</span>
                </div>
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function B2bDialog({ client }: { client?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateB2bClient();
  const updateMutation = useUpdateB2bClient();
  
  const isEdit = !!client;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      companyName: formData.get("companyName"),
      managerName: formData.get("managerName"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      brandConcept: formData.get("brandConcept"),
      targetCustomer: formData.get("targetCustomer"),
      desiredProductType: formData.get("desiredProductType"),
      desiredFunction: formData.get("desiredFunction"),
      expectedQuantity: numOrUndefined(formData.get("expectedQuantity")),
      consultationStatus: formData.get("consultationStatus"),
      proposedFormula: formData.get("proposedFormula"),
      estimatedQuote: numOrUndefined(formData.get("estimatedQuote")),
      memo: formData.get("memo"),
    };

    if (isEdit) {
      updateMutation.mutate({ id: client.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListB2bClientsQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListB2bClientsQueryKey() });
          setOpen(false);
          toast({ title: "생성 완료" });
        }
      });
    }
  };

  const statuses = ['신규', '상담중', '제안완료', '계약검토', '계약완료'];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
        ) : (
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> B2B 의뢰 등록</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? 'B2B 의뢰 수정' : '신규 B2B 의뢰 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          
          <div className="grid grid-cols-2 gap-4">
            <h4 className="col-span-2 font-serif text-primary border-b pb-2 text-sm font-medium">고객사 정보</h4>
            
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>회사/브랜드명 *</Label>
              <Input name="companyName" defaultValue={client?.companyName} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>담당자명</Label>
              <Input name="managerName" defaultValue={client?.managerName} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>연락처</Label>
              <Input name="phone" defaultValue={client?.phone} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>이메일</Label>
              <Input type="email" name="email" defaultValue={client?.email} />
            </div>

            <h4 className="col-span-2 font-serif text-primary border-b pb-2 text-sm font-medium mt-4">개발 의뢰 내용</h4>

            <div className="space-y-2 col-span-2">
              <Label>브랜드 컨셉</Label>
              <Textarea name="brandConcept" defaultValue={client?.brandConcept} rows={2} placeholder="ex) 비건 지향, 클린 뷰티 더마코스메틱" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>타겟 고객</Label>
              <Input name="targetCustomer" defaultValue={client?.targetCustomer} placeholder="ex) 2030 민감성 트러블 피부" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>희망 제형</Label>
              <Select name="desiredProductType" defaultValue={client?.desiredProductType}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="앰플">앰플</SelectItem>
                  <SelectItem value="세럼">세럼</SelectItem>
                  <SelectItem value="크림">크림</SelectItem>
                  <SelectItem value="토너">토너</SelectItem>
                  <SelectItem value="로션">로션</SelectItem>
                  <SelectItem value="기타">기타</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>희망 기능성/효능</Label>
              <Input name="desiredFunction" defaultValue={client?.desiredFunction} placeholder="ex) 미백/주름 이중 기능성, 병풀추출물 고함량" />
            </div>

            <h4 className="col-span-2 font-serif text-primary border-b pb-2 text-sm font-medium mt-4">상담 및 견적</h4>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>상담 상태</Label>
              <Select name="consultationStatus" defaultValue={client?.consultationStatus || '신규'}>
                <SelectTrigger><SelectValue placeholder="상태 선택" /></SelectTrigger>
                <SelectContent>
                  {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>예상 수량</Label>
              <Input type="number" name="expectedQuantity" defaultValue={client?.expectedQuantity} />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>제안 포뮬러 (랩 내부 검토용)</Label>
              <Input name="proposedFormula" defaultValue={client?.proposedFormula} placeholder="생성된 포뮬러명 매핑" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>예상 견적 (₩)</Label>
              <Input type="number" name="estimatedQuote" defaultValue={client?.estimatedQuote} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>메모</Label>
              <Input name="memo" defaultValue={client?.memo} />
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
