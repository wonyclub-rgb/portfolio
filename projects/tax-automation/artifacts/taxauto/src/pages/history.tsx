import React from "react";
import { useListHistory } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileCheck2, AlertTriangle, PlayCircle } from "lucide-react";

export default function History() {
  const { data: history, isLoading } = useListHistory();

  const getStatusBadge = (status: string) => {
    switch(status) {
      case '완료':
        return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">처리완료</Badge>;
      case '검토필요':
        return <Badge className="bg-amber-50 text-amber-700 border-amber-200">검토필요</Badge>;
      case '진행중':
        return <Badge className="bg-blue-50 text-blue-700 border-blue-200"><PlayCircle className="w-3 h-3 mr-1 inline" />진행중</Badge>;
      case '실패':
        return <Badge className="bg-red-50 text-red-700 border-red-200">오류</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">처리 이력</h1>
        <p className="text-slate-500 mt-1">파일 업로드 및 AI 자동분개 실행 기록을 확인합니다.</p>
      </div>

      <Card className="shadow-sm border-slate-200">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[180px]">처리일시</TableHead>
                <TableHead>고객사명</TableHead>
                <TableHead>업로드 파일명</TableHead>
                <TableHead className="text-right">총 거래건수</TableHead>
                <TableHead className="text-right">자동분개 성공</TableHead>
                <TableHead className="text-right">수동 검토</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead className="text-center">상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    이력을 불러오는 중입니다...
                  </TableCell>
                </TableRow>
              ) : !history || history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                    처리 이력이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                history.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="text-sm text-slate-600 font-medium">
                      {format(new Date(entry.processedAt), 'yyyy-MM-dd HH:mm:ss')}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">{entry.customerName}</TableCell>
                    <TableCell className="text-sm text-slate-600 flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-slate-400" />
                      {entry.fileName}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">{entry.txCount}건</TableCell>
                    <TableCell className="text-right font-mono text-emerald-600 font-medium">{entry.successCount}건</TableCell>
                    <TableCell className="text-right font-mono text-amber-600 font-medium">
                      {entry.reviewCount > 0 ? (
                        <span className="flex items-center justify-end gap-1">
                          <AlertTriangle className="w-3 h-3" /> {entry.reviewCount}건
                        </span>
                      ) : (
                        '0건'
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{entry.manager}</TableCell>
                    <TableCell className="text-center">{getStatusBadge(entry.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
