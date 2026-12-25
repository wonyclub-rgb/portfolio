import { useGetPipeline, useUpdateCustomerStage, useGetSettings, getGetPipelineQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Pipeline() {
  const { data: stages, isLoading } = useGetPipeline();
  const { data: settings } = useGetSettings();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const salesStagesSetting = settings?.find(s => s.key === "salesStages")?.value;
  const availableStages = salesStagesSetting ? JSON.parse(salesStagesSetting) : [
    "신규문의", "상담대기", "1차상담", "견적전달", "계약검토", "계약완료", "보류", "실패"
  ];

  const updateStage = useUpdateCustomerStage({
    mutation: {
      onSuccess: () => {
        toast({ title: "영업단계 변경 완료" });
        queryClient.invalidateQueries({ queryKey: getGetPipelineQueryKey() });
      }
    }
  });

  if (isLoading || !stages) {
    return (
      <div className="flex-1 space-y-4 p-8 pt-6">
        <h2 className="text-3xl font-bold tracking-tight">영업 파이프라인</h2>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="w-80 shrink-0 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-theme(spacing.16))] p-8 pt-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-3xl font-bold tracking-tight">영업 파이프라인</h2>
      </div>

      <div className="flex-1 overflow-x-auto">
        <div className="flex h-full gap-4 pb-4">
          {stages.map((stage) => (
            <div key={stage.stage} className="flex flex-col w-80 shrink-0 bg-slate-50/50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-800">
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 rounded-t-lg flex items-center justify-between">
                <h3 className="font-semibold text-sm">{stage.stage} <span className="text-slate-500 ml-1">({stage.count})</span></h3>
                <div className="text-xs font-medium text-slate-500">
                  {stage.estimatedRevenue.toLocaleString()}원
                </div>
              </div>
              <div className="p-3 flex-1 overflow-y-auto space-y-3">
                {stage.customers.map((customer) => (
                  <Card key={customer.id} className="cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-sm">
                    <CardHeader className="p-3 pb-2">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-sm font-bold flex items-center gap-2">
                          {customer.name}
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            {customer.customerGrade}
                          </Badge>
                        </CardTitle>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="text-slate-400 hover:text-slate-600 focus:outline-none h-6 w-6 flex items-center justify-center rounded">
                              <ChevronDown className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {availableStages.map((st: string) => (
                              <DropdownMenuItem 
                                key={st} 
                                disabled={st === stage.stage}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateStage.mutate({ id: customer.id, data: { salesStage: st } });
                                }}
                              >
                                {st}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>

                      </div>
                      <div className="text-xs text-slate-500">{customer.interestProduct || "관심상품 없음"}</div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                      <div className="flex justify-between items-end mt-2">
                        <div className="text-xs text-slate-400">
                          {customer.manager || "담당자 미지정"}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(customer.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}