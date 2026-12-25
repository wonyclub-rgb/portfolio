import { useState } from "react";
import { useListCustomers, useRecommendFormula, useListFormulas, useDeleteFormula, getListFormulasQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Trash2, CheckCircle2, AlertTriangle, Beaker } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function RecommendPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: customers } = useListCustomers();
  const { data: formulas, isLoading: isFormulasLoading } = useListFormulas();
  
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const recommendMutation = useRecommendFormula();
  const deleteMutation = useDeleteFormula();

  const handleRecommend = () => {
    if (!selectedCustomerId) return;
    recommendMutation.mutate({ id: parseInt(selectedCustomerId) }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFormulasQueryKey() });
        toast({ title: "추천 완료", description: "AI 맞춤형 소재 조합이 생성되었습니다." });
      },
      onError: () => toast({ title: "추천 실패", description: "추천 생성 중 오류가 발생했습니다.", variant: "destructive" })
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListFormulasQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif text-primary">AI 맞춤형 소재 조합 추천</h2>
          <p className="text-muted-foreground mt-1">고객의 피부/생활 분석 데이터를 기반으로 최적의 원료 조합을 도출합니다.</p>
        </div>
        
        <div className="flex gap-2 items-center bg-card p-2 rounded-lg border shadow-sm">
          <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
            <SelectTrigger className="w-[200px] border-none bg-transparent focus:ring-0">
              <SelectValue placeholder="고객 선택" />
            </SelectTrigger>
            <SelectContent>
              {customers?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={handleRecommend} 
            disabled={!selectedCustomerId || recommendMutation.isPending}
            className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
          >
            {recommendMutation.isPending ? <Sparkles className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            조합 생성
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isFormulasLoading ? (
          [1,2,3].map(i => <Skeleton key={i} className="h-64 rounded-xl" />)
        ) : formulas?.map(formula => (
          <Card key={formula.id} className="border-none shadow-md overflow-hidden bg-gradient-to-br from-card to-muted flex flex-col group">
            <div className="h-2 bg-gradient-to-r from-primary to-secondary w-full"></div>
            <CardHeader className="pb-2 relative">
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => handleDelete(formula.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <div className="flex justify-between items-start mr-8">
                <div>
                  <Badge className="mb-2 bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">{formula.productType}</Badge>
                  <CardTitle className="font-serif text-xl">{formula.formulaName}</CardTitle>
                </div>
              </div>
              <CardDescription className="text-primary font-medium mt-1">For {formula.customerName}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1 font-medium">핵심 원료</p>
                <div className="flex flex-wrap gap-1">
                  {formula.mainIngredients?.map(i => <Badge key={i} variant="secondary" className="text-xs py-0 h-5">{i}</Badge>)}
                </div>
              </div>
              
              <div>
                <p className="text-xs text-muted-foreground mb-1 font-medium">보조 원료</p>
                <div className="flex flex-wrap gap-1">
                  {formula.subIngredients?.map(i => <Badge key={i} variant="outline" className="text-xs py-0 h-5">{i}</Badge>)}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-border/50">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>적합도</span>
                    <span className="font-medium">{formula.suitabilityScore}점</span>
                  </div>
                  <Progress value={formula.suitabilityScore} className="h-1.5" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>안정성 예측</span>
                    <span className="font-medium">{formula.stabilityScore}점</span>
                  </div>
                  <Progress value={formula.stabilityScore} className="h-1.5 [&>div]:bg-secondary" />
                </div>
              </div>

              {formula.cautionNote && (
                <div className="bg-destructive/10 text-destructive text-xs p-2 rounded flex items-start gap-2">
                  <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                  <p>{formula.cautionNote}</p>
                </div>
              )}
            </CardContent>
            <CardFooter className="bg-background/50 border-t p-4 flex justify-between text-sm">
              <div className="text-muted-foreground flex items-center gap-1">
                <Beaker className="h-4 w-4" />
                난이도: {formula.difficulty}
              </div>
              <div className="font-medium">
                단가 ₩{formula.estimatedCost?.toLocaleString()}
              </div>
            </CardFooter>
          </Card>
        ))}
        {formulas?.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            <Sparkles className="h-12 w-12 mx-auto opacity-20 mb-4" />
            <p>아직 생성된 추천 조합이 없습니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}
