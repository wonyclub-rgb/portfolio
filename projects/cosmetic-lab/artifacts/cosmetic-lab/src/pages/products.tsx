import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Box as BoxIcon, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProductsPage() {
  const { data: products, isLoading } = useListProducts();
  const [search, setSearch] = useState("");
  const deleteMutation = useDeleteProduct();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = products?.filter(p => 
    p.productName.toLowerCase().includes(search.toLowerCase()) || 
    p.customerName?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const getStatusColor = (status?: string | null) => {
    switch(status) {
      case '설계중': return 'bg-gray-100 text-gray-800';
      case '시제품테스트': return 'bg-blue-100 text-blue-800';
      case '확정': return 'bg-primary/10 text-primary';
      case '생산중': return 'bg-orange-100 text-orange-800';
      case '완료': return 'bg-secondary/20 text-secondary-foreground';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">맞춤형 제품 설계</h2>
          <p className="text-muted-foreground mt-1 text-sm">포뮬러를 바탕으로 한 구체적인 제품 스펙 및 생산 계획</p>
        </div>
        
        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="제품명, 고객명 검색" 
              className="pl-9" 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <ProductDialog />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          [1,2,3,4].map(i => <Skeleton key={i} className="h-[350px] rounded-xl" />)
        ) : filtered?.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground bg-card border border-dashed rounded-xl">
            검색 결과가 없습니다.
          </div>
        ) : (
          filtered?.map((product) => (
            <Card key={product.id} className="border-none shadow-sm hover:shadow-md transition-shadow flex flex-col bg-card">
              <CardHeader className="pb-3 border-b">
                <div className="flex justify-between items-start mb-2">
                  <Badge className={`${getStatusColor(product.status)} border-transparent font-normal`}>
                    {product.status || '상태 없음'}
                  </Badge>
                  <div className="flex gap-1">
                    <ProductDialog product={product} />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(product.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="font-serif text-xl">{product.productName}</CardTitle>
                {product.customerName && <CardDescription>For {product.customerName}</CardDescription>}
              </CardHeader>
              <CardContent className="flex-1 pt-4 space-y-4 text-sm">
                <div className="flex gap-2 text-xs">
                  <Badge variant="outline" className="border-primary/20 text-primary">{product.productType}</Badge>
                  <Badge variant="outline">{product.skinConcern}</Badge>
                </div>
                
                <div>
                  <span className="text-muted-foreground block text-xs mb-1">핵심 기능</span>
                  <p className="font-medium">{product.keyFunction}</p>
                </div>

                <div>
                  <span className="text-muted-foreground block text-xs mb-1">주요 원료</span>
                  <div className="flex flex-wrap gap-1">
                    {product.mainIngredients?.map(i => <span key={i} className="bg-muted px-2 py-0.5 rounded text-xs">{i}</span>)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-muted-foreground block">발림성</span> {product.texture || '-'}</div>
                  <div><span className="text-muted-foreground block">향취</span> {product.scent || '-'}</div>
                </div>
              </CardContent>
              <CardFooter className="bg-muted/30 pt-4 flex justify-between border-t text-sm">
                <div>
                  <span className="text-muted-foreground text-xs block">예상 단가</span>
                  <span className="font-medium font-serif text-primary">₩{product.expectedCost?.toLocaleString()}</span>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-xs block">생산 계획</span>
                  <span className="font-medium">{product.productionQuantity?.toLocaleString()}ea</span>
                </div>
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function ProductDialog({ product }: { product?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  
  const isEdit = !!product;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      productName: formData.get("productName"),
      concept: formData.get("concept"),
      productType: formData.get("productType"),
      skinConcern: formData.get("skinConcern"),
      keyFunction: formData.get("keyFunction"),
      mainIngredients: formData.get("mainIngredients")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      subIngredients: formData.get("subIngredients")?.toString().split(',').map(s => s.trim()).filter(Boolean),
      texture: formData.get("texture"),
      usability: formData.get("usability"),
      scent: formData.get("scent"),
      usageGuide: formData.get("usageGuide"),
      expectedCost: numOrUndefined(formData.get("expectedCost")),
      expectedPrice: numOrUndefined(formData.get("expectedPrice")),
      productionQuantity: numOrUndefined(formData.get("productionQuantity")),
      status: formData.get("status"),
      memo: formData.get("memo"),
    };

    if (isEdit) {
      updateMutation.mutate({ id: product.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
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
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> 제품 설계 추가</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '제품 설계 수정' : '신규 제품 설계'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제품명 *</Label>
              <Input name="productName" defaultValue={product?.productName} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>상태</Label>
              <Select name="status" defaultValue={product?.status || "설계중"}>
                <SelectTrigger><SelectValue placeholder="상태 선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="설계중">설계중</SelectItem>
                  <SelectItem value="시제품테스트">시제품테스트</SelectItem>
                  <SelectItem value="확정">확정</SelectItem>
                  <SelectItem value="생산중">생산중</SelectItem>
                  <SelectItem value="완료">완료</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label>제품 컨셉</Label>
              <Input name="concept" defaultValue={product?.concept} placeholder="ex) 고보습 진정 더마 크림" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>제형</Label>
              <Select name="productType" defaultValue={product?.productType}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="앰플">앰플</SelectItem>
                  <SelectItem value="세럼">세럼</SelectItem>
                  <SelectItem value="크림">크림</SelectItem>
                  <SelectItem value="토너">토너</SelectItem>
                  <SelectItem value="로션">로션</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>타겟 피부 고민</Label>
              <Input name="skinConcern" defaultValue={product?.skinConcern} placeholder="ex) 악건성, 속당김" />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>핵심 기능</Label>
              <Input name="keyFunction" defaultValue={product?.keyFunction} placeholder="ex) 48시간 보습 지속, 피부 장벽 2중 강화" />
            </div>
            
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>주요 원료 (콤마로 구분)</Label>
              <Input name="mainIngredients" defaultValue={product?.mainIngredients?.join(', ')} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>보조 원료 (콤마로 구분)</Label>
              <Input name="subIngredients" defaultValue={product?.subIngredients?.join(', ')} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>발림성 (Texture)</Label>
              <Input name="texture" defaultValue={product?.texture} placeholder="ex) 끈적임 없는 수분 젤 타임" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>향취 (Scent)</Label>
              <Input name="scent" defaultValue={product?.scent} placeholder="ex) 무향 (알러지 프리)" />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>예상 단가 (₩)</Label>
              <Input type="number" name="expectedCost" defaultValue={product?.expectedCost} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>예상 소비자가 (₩)</Label>
              <Input type="number" name="expectedPrice" defaultValue={product?.expectedPrice} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>생산 계획 수량</Label>
              <Input type="number" name="productionQuantity" defaultValue={product?.productionQuantity} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>사용법</Label>
              <Input name="usageGuide" defaultValue={product?.usageGuide} />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>메모</Label>
              <Textarea name="memo" defaultValue={product?.memo || ''} rows={3} />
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
