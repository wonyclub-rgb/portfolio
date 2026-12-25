import { useListDuplicates, useScanDuplicates, useMergeDuplicate, useIgnoreDuplicate, useRegisterDuplicateAsNew } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, RefreshCw, CheckCircle, XCircle, PlusCircle } from "lucide-react";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { getListDuplicatesQueryKey } from "@workspace/api-client-react";

export default function Duplicates() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: duplicates, isLoading } = useListDuplicates();

  const scan = useScanDuplicates({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "검사 완료", description: `${data.found}건의 중복 의심 항목이 발견되었습니다.` });
        queryClient.invalidateQueries({ queryKey: getListDuplicatesQueryKey() });
      }
    }
  });

  const merge = useMergeDuplicate({
    mutation: {
      onSuccess: () => {
        toast({ title: "병합 완료" });
        queryClient.invalidateQueries({ queryKey: getListDuplicatesQueryKey() });
      }
    }
  });

  const ignore = useIgnoreDuplicate({
    mutation: {
      onSuccess: () => {
        toast({ title: "무시 처리됨" });
        queryClient.invalidateQueries({ queryKey: getListDuplicatesQueryKey() });
      }
    }
  });

  const registerNew = useRegisterDuplicateAsNew({
    mutation: {
      onSuccess: () => {
        toast({ title: "신규 등록 완료" });
        queryClient.invalidateQueries({ queryKey: getListDuplicatesQueryKey() });
      }
    }
  });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">중복 관리</h2>
          <p className="text-muted-foreground mt-1">시스템에 등록된 중복 의심 데이터를 검토하고 정리합니다.</p>
        </div>
        <Button onClick={() => scan.mutate()} disabled={scan.isPending}>
          <RefreshCw className={`mr-2 h-4 w-4 ${scan.isPending ? 'animate-spin' : ''}`} /> 중복 재검사
        </Button>
      </div>

      <div className="space-y-4">
        {duplicates?.map((group) => (
          <Card key={group.id} className="overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="bg-yellow-50 dark:bg-yellow-900/10 border-b border-yellow-100 dark:border-yellow-900/20 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center text-yellow-800 dark:text-yellow-500 font-medium text-sm">
                <AlertCircle className="w-4 h-4 mr-2" />
                {group.duplicateReason}
              </div>
              <div className="text-xs text-slate-500">{new Date(group.createdAt).toLocaleString()}</div>
            </div>
            
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x border-b">
              <div className="p-6 space-y-4">
                <div className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">기존 고객 데이터</div>
                {group.existingCustomer ? (
                  <div className="space-y-2 text-sm">
                    <div className="grid grid-cols-3"><span className="text-slate-500">이름</span><span className="col-span-2 font-medium">{group.existingCustomer.name}</span></div>
                    <div className="grid grid-cols-3"><span className="text-slate-500">연락처</span><span className="col-span-2">{group.existingCustomer.phone}</span></div>
                    <div className="grid grid-cols-3"><span className="text-slate-500">이메일</span><span className="col-span-2">{group.existingCustomer.email || "-"}</span></div>
                    <div className="grid grid-cols-3"><span className="text-slate-500">상태</span><span className="col-span-2">{group.existingCustomer.consultationStatus}</span></div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-500 italic">삭제되었거나 없는 고객</div>
                )}
              </div>
              <div className="p-6 space-y-4 bg-slate-50/50 dark:bg-slate-900/20">
                <div className="text-sm font-semibold text-primary uppercase tracking-wider mb-2">새로 입력된 데이터</div>
                <div className="space-y-2 text-sm">
                  <div className="grid grid-cols-3"><span className="text-slate-500">이름</span><span className="col-span-2 font-medium">{group.candidate.name || "-"}</span></div>
                  <div className="grid grid-cols-3"><span className="text-slate-500">연락처</span><span className="col-span-2 text-primary font-medium bg-primary/10 px-1 -ml-1 rounded">{group.candidate.phone || "-"}</span></div>
                  <div className="grid grid-cols-3"><span className="text-slate-500">이메일</span><span className="col-span-2">{group.candidate.email || "-"}</span></div>
                  <div className="grid grid-cols-3"><span className="text-slate-500">문의내용</span><span className="col-span-2 line-clamp-2">{group.candidate.inquiryContent || "-"}</span></div>
                </div>
              </div>
            </div>
            
            <CardFooter className="bg-slate-50 dark:bg-slate-900/50 px-6 py-4 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => ignore.mutate({ id: group.id })} disabled={ignore.isPending}>
                <XCircle className="w-4 h-4 mr-2" /> 무시
              </Button>
              <Button variant="secondary" onClick={() => registerNew.mutate({ id: group.id })} disabled={registerNew.isPending}>
                <PlusCircle className="w-4 h-4 mr-2" /> 별도 등록
              </Button>
              <Button onClick={() => merge.mutate({ id: group.id })} disabled={merge.isPending}>
                <CheckCircle className="w-4 h-4 mr-2" /> 기존 고객에 병합
              </Button>
            </CardFooter>
          </Card>
        ))}

        {!isLoading && duplicates?.length === 0 && (
          <div className="text-center py-24 text-slate-500 border border-dashed rounded-lg bg-slate-50 dark:bg-slate-900/20">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white">중복 의심 건이 없습니다</h3>
            <p className="mt-1">고객 데이터가 깨끗하게 관리되고 있습니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}