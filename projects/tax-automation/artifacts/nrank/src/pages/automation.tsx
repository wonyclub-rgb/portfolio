import { useListNrankAutomationLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw } from "lucide-react";

function StatusCell({ status }: { status: string }) {
  if (status === "완료" || status === "성공") return <Badge variant="secondary" className="bg-green-100 text-green-700 border-0 gap-1"><CheckCircle2 className="w-3 h-3" /> {status}</Badge>;
  if (status === "일부실패" || status === "부분성공") return <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-0 gap-1"><AlertTriangle className="w-3 h-3" /> {status}</Badge>;
  if (status === "실패") return <Badge variant="secondary" className="bg-red-100 text-red-700 border-0 gap-1"><XCircle className="w-3 h-3" /> 실패</Badge>;
  return <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-0">{status}</Badge>;
}

export default function Automation() {
  const { data: logs, isLoading } = useListNrankAutomationLogs();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">자동화 로그</h1>
        <p className="text-slate-500 mt-1">순위 수집 자동화 작업의 실행 이력입니다.</p>
      </div>

      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><RefreshCw className="w-5 h-5 text-primary" /> 실행 내역</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>실행 시각</TableHead>
                  <TableHead>대상 키워드</TableHead>
                  <TableHead className="text-center">상품 수</TableHead>
                  <TableHead className="text-center">성공</TableHead>
                  <TableHead className="text-center">실패</TableHead>
                  <TableHead className="text-center">상태</TableHead>
                  <TableHead>메모</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!logs || logs.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-12 text-slate-500">자동화 실행 기록이 없습니다.</TableCell></TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-slate-50/80">
                      <TableCell className="text-slate-600 text-sm font-mono">{format(new Date(log.executedAt), "yyyy-MM-dd HH:mm")}</TableCell>
                      <TableCell className="font-medium text-slate-900">{log.keyword || "전체"}</TableCell>
                      <TableCell className="text-center">{log.productCount}</TableCell>
                      <TableCell className="text-center text-green-600 font-medium">{log.successCount}</TableCell>
                      <TableCell className="text-center text-red-600 font-medium">{log.failedCount}</TableCell>
                      <TableCell className="text-center"><StatusCell status={log.status} /></TableCell>
                      <TableCell className="text-slate-500 text-sm">{log.memo || "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
