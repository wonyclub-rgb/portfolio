import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListIngredients, useCreateIngredient, useUpdateIngredient, useDeleteIngredient, getListIngredientsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function IngredientsPage() {
  const { data: ingredients, isLoading } = useListIngredients();
  const [search, setSearch] = useState("");
  const deleteMutation = useDeleteIngredient();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = ingredients?.filter(i => 
    i.name.toLowerCase().includes(search.toLowerCase()) || 
    i.efficacy?.some(e => e.toLowerCase().includes(search.toLowerCase()))
  );

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListIngredientsQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">기능성 원료 DB</h2>
          <p className="text-muted-foreground mt-1 text-sm">코스메틱 랩의 핵심 원료 데이터베이스</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="원료명, 효능 검색" 
              className="pl-9" 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <IngredientDialog />
        </div>
      </div>

      <div className="border rounded-xl bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[200px]">원료명</TableHead>
              <TableHead>주요 효능</TableHead>
              <TableHead>적용 제형</TableHead>
              <TableHead>권장 비율</TableHead>
              <TableHead className="text-right">단가 (₩)</TableHead>
              <TableHead className="text-right">재고</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center h-24 text-muted-foreground">로딩 중...</TableCell></TableRow>
            ) : filtered?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center h-24 text-muted-foreground">검색 결과가 없습니다.</TableCell></TableRow>
            ) : (
              filtered?.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium font-serif">{item.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {item.efficacy?.map(e => <Badge key={e} variant="secondary" className="text-xs font-normal">{e}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {item.productTypes?.map(pt => <Badge key={pt} variant="outline" className="text-xs font-normal border-primary/20 text-primary">{pt}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{item.recommendedRatio || '-'}</TableCell>
                  <TableCell className="text-right text-sm">{item.unitCost?.toLocaleString() || '-'}</TableCell>
                  <TableCell className="text-right text-sm">{item.stockQuantity?.toLocaleString() || '-'}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <IngredientDialog ingredient={item} />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(item.id)}>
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

function IngredientDialog({ ingredient }: { ingredient?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateIngredient();
  const updateMutation = useUpdateIngredient();
  
  const isEdit = !!ingredient;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      name: formData.get("name"),
      recommendedRatio: formData.get("recommendedRatio"),
      unitCost: numOrUndefined(formData.get("unitCost")),
      stockQuantity: numOrUndefined(formData.get("stockQuantity")),
      efficacy: formData.get("efficacy")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      suitableSkinType: formData.get("suitableSkinType")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      cautionSkinType: formData.get("cautionSkinType")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      compatibleIngredients: formData.get("compatibleIngredients")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      cautionIngredients: formData.get("cautionIngredients")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      productTypes: formData.get("productTypes")?.toString().split(',').map(s => s.trim()).filter(Boolean),
    };

    if (isEdit) {
      updateMutation.mutate({ id: ingredient.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListIngredientsQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListIngredientsQueryKey() });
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
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> 원료 등록</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '원료 정보 수정' : '신규 원료 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>원료명 *</Label>
              <Input name="name" defaultValue={ingredient?.name} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>권장 비율 (%)</Label>
              <Input name="recommendedRatio" defaultValue={ingredient?.recommendedRatio} placeholder="ex) 1-5%" />
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label>주요 효능 (콤마로 구분)</Label>
              <Input name="efficacy" defaultValue={ingredient?.efficacy?.join(', ')} placeholder="ex) 보습, 진정, 피부장벽강화" />
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label>적용 제형 (콤마로 구분)</Label>
              <Input name="productTypes" defaultValue={ingredient?.productTypes?.join(', ')} placeholder="ex) 앰플, 세럼, 크림" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>적합 피부 타입</Label>
              <Input name="suitableSkinType" defaultValue={ingredient?.suitableSkinType?.join(', ')} placeholder="ex) 건성, 민감성" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>주의 피부 타입</Label>
              <Input name="cautionSkinType" defaultValue={ingredient?.cautionSkinType?.join(', ')} placeholder="ex) 지성" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>시너지 원료</Label>
              <Input name="compatibleIngredients" defaultValue={ingredient?.compatibleIngredients?.join(', ')} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>배합 금기 원료</Label>
              <Input name="cautionIngredients" defaultValue={ingredient?.cautionIngredients?.join(', ')} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>단가 (₩/kg)</Label>
              <Input type="number" name="unitCost" defaultValue={ingredient?.unitCost} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>현재 재고 (kg)</Label>
              <Input type="number" name="stockQuantity" defaultValue={ingredient?.stockQuantity} />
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
