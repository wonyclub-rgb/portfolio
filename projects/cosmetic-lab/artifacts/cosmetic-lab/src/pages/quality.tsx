import { useState } from "react";
import { useListQualityTests, useCreateQualityTest, useUpdateQualityTest, useDeleteQualityTest, getListQualityTestsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function QualityPage() {
  const { data: tests, isLoading } = useListQualityTests();
  const [search, setSearch] = useState("");
  const deleteMutation = useDeleteQualityTest();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = tests?.filter(t => 
    t.prototypeName.toLowerCase().includes(search.toLowerCase()) || 
    t.orderNumber?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListQualityTestsQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const getResultColor = (result?: string | null) => {
    switch(result) {
      case '통과': return 'bg-primary/20 text-primary-foreground';
      case '보완필요': return 'bg-destructive/10 text-destructive';
      case '검사중': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">시제품·품질검증 관리</h2>
          <p className="text-muted-foreground mt-1 text-sm">생산된 시제품의 물리/화학적 특성 및 관능 평가 데이터</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="시제품명, 주문번호 검색" 
              className="pl-9" 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <TestDialog />
        </div>
      </div>

      <div className="border rounded-xl bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>시제품명 (주문번호)</TableHead>
              <TableHead>제형</TableHead>
              <TableHead>기본 검사 (pH/점도/색상)</TableHead>
              <TableHead>사용감/관능</TableHead>
              <TableHead>안정성</TableHead>
              <TableHead>최종 결과</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center h-24 text-muted-foreground"><Skeleton className="h-full w-full" /></TableCell></TableRow>
            ) : filtered?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center h-24 text-muted-foreground">검색 결과가 없습니다.</TableCell></TableRow>
            ) : (
              filtered?.map((test) => (
                <TableRow key={test.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="font-medium font-serif text-sm">{test.prototypeName}</div>
                    <div className="text-xs text-muted-foreground">{test.orderNumber || '-'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal text-xs">{test.productType}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs space-y-1">
                      <div><span className="text-muted-foreground">pH:</span> {test.ph || '-'}</div>
                      <div><span className="text-muted-foreground">점도:</span> {test.viscosity || '-'}</div>
                      <div><span className="text-muted-foreground">색상:</span> {test.color || '-'}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs max-w-[200px] truncate" title={test.textureFeedback || ''}>{test.textureFeedback || '-'}</div>
                    <div className="text-xs text-muted-foreground mt-1">향: {test.scent || '-'}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <span className="text-xs">{test.stabilityStatus || '-'}</span>
                      {test.irritationWarning && (
                        <Badge variant="destructive" className="text-[10px] px-1 py-0 h-4"><AlertCircle className="h-3 w-3 mr-1" />자극주의</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${getResultColor(test.finalResult)} border-transparent font-normal`}>
                      {test.finalResult || '검사중'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <TestDialog test={test} />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(test.id)}>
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

function TestDialog({ test }: { test?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateQualityTest();
  const updateMutation = useUpdateQualityTest();
  
  const isEdit = !!test;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      prototypeName: formData.get("prototypeName"),
      productType: formData.get("productType"),
      manufacturedDate: formData.get("manufacturedDate"),
      ph: formData.get("ph") ? Number(formData.get("ph")) : null,
      viscosity: formData.get("viscosity"),
      color: formData.get("color"),
      scent: formData.get("scent"),
      textureFeedback: formData.get("textureFeedback"),
      stabilityStatus: formData.get("stabilityStatus"),
      irritationWarning: formData.get("irritationWarning") === 'on',
      customerFeedback: formData.get("customerFeedback"),
      improvementNote: formData.get("improvementNote"),
      finalResult: formData.get("finalResult"),
    };

    if (isEdit) {
      updateMutation.mutate({ id: test.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListQualityTestsQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListQualityTestsQueryKey() });
          setOpen(false);
          toast({ title: "생성 완료" });
        }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
        ) : (
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> 검사 기록 등록</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '검사 기록 수정' : '신규 검사 기록 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>시제품명 *</Label>
              <Input name="prototypeName" defaultValue={test?.prototypeName} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제형</Label>
              <Input name="productType" defaultValue={test?.productType} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제조일</Label>
              <Input type="date" name="manufacturedDate" defaultValue={test?.manufacturedDate?.split('T')[0]} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>최종 결과</Label>
              <Select name="finalResult" defaultValue={test?.finalResult || '검사중'}>
                <SelectTrigger><SelectValue placeholder="결과 선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="검사중">검사중</SelectItem>
                  <SelectItem value="통과">통과</SelectItem>
                  <SelectItem value="보완필요">보완필요</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 border-t pt-4 mt-2">
              <h4 className="font-serif font-medium mb-4 text-primary">물리/화학적 검사</h4>
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>pH</Label>
              <Input type="number" step="0.1" name="ph" defaultValue={test?.ph} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>점도</Label>
              <Input name="viscosity" defaultValue={test?.viscosity} placeholder="ex) 4,500 cps" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>색상</Label>
              <Input name="color" defaultValue={test?.color} placeholder="ex) 반투명 백색" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>향취</Label>
              <Input name="scent" defaultValue={test?.scent} />
            </div>

            <div className="col-span-2 border-t pt-4 mt-2">
              <h4 className="font-serif font-medium mb-4 text-primary">관능 및 안정성 평가</h4>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>사용감 평가</Label>
              <Textarea name="textureFeedback" defaultValue={test?.textureFeedback} rows={2} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>안정성 상태</Label>
              <Input name="stabilityStatus" defaultValue={test?.stabilityStatus} placeholder="ex) 고온/저온 안정 (4주)" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1 flex items-end pb-2">
              <div className="flex items-center space-x-2">
                <Checkbox id="irritationWarning" name="irritationWarning" defaultChecked={test?.irritationWarning} />
                <Label htmlFor="irritationWarning" className="text-destructive font-medium">자극 주의 (패치테스트 이상)</Label>
              </div>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>고객 피드백</Label>
              <Textarea name="customerFeedback" defaultValue={test?.customerFeedback} rows={2} />
            </div>
            <div className="space-y-2 col-span-2">
              <Label>보완 사항</Label>
              <Textarea name="improvementNote" defaultValue={test?.improvementNote} rows={2} />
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
