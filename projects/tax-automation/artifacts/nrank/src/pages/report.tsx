import { useState } from "react";
import Papa from "papaparse";
import { useGetNrankReport, useListNrankKeywords } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, TrendingUp, Trophy, MessageSquare, ShoppingCart, CheckCircle2 } from "lucide-react";

export default function Report() {
  const [days, setDays] = useState<string>("30");
  const [keywordId, setKeywordId] = useState<string>("all");
  const { data: keywords } = useListNrankKeywords();
  const { data: report, isLoading } = useGetNrankReport({
    days: Number(days),
    keywordId: keywordId === "all" ? undefined : Number(keywordId),
  });

  const handleDownload = () => {
    if (!report) return;
    const csvData = report.rows.map((r) => ({
      상품명: r.productName,
      키워드: r.keyword,
      시작순위: r.startRank ?? "순위권외",
      종료순위: r.endRank ?? "순위권외",
      최고순위: r.bestRank ?? "-",
      순위변동: r.rankChange,
      리뷰증가: r.reviewIncrease,
      구매증가: r.purchaseIncrease,
      목표순위: r.targetRank,
      목표달성: r.achieved ? "달성" : "미달성",
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nrank_report_${report.fromDate}_${report.toDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">순위 보고서</h1>
          <p className="text-slate-500 mt-1">기간별 순위 변화와 성과를 분석합니다.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={keywordId} onValueChange={setKeywordId}>
            <SelectTrigger className="w-40 bg-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 키워드</SelectItem>
              {keywords?.map((k) => <SelectItem key={k.id} value={String(k.id)}>{k.keyword}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-32 bg-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">최근 7일</SelectItem>
              <SelectItem value="30">최근 30일</SelectItem>
              <SelectItem value="90">최근 90일</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleDownload} disabled={!report || report.rows.length === 0}>
            <Download className="w-4 h-4 mr-2" /> CSV 다운로드
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : !report ? (
        <div className="text-slate-500">보고서를 불러오지 못했습니다.</div>
      ) : (
        <>
          <Card className="bg-slate-50/80 border-slate-200">
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2 text-slate-700"><FileText className="w-4 h-4" /> 분석 요약 ({report.fromDate} ~ {report.toDate})</CardTitle></CardHeader>
            <CardContent><p className="text-slate-700 leading-relaxed whitespace-pre-line">{report.summary}</p></CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">평균 순위</CardTitle><TrendingUp className="w-4 h-4 text-primary" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{report.avgRank != null ? report.avgRank.toFixed(1) : "-"}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">최고 순위</CardTitle><Trophy className="w-4 h-4 text-blue-500" /></CardHeader><CardContent><div className="text-2xl font-bold text-blue-600">{report.bestRank != null ? `${report.bestRank}위` : "-"}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">최저 순위</CardTitle><TrendingUp className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-700">{report.worstRank != null ? `${report.worstRank}위` : "-"}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">순위 개선합</CardTitle><TrendingUp className="w-4 h-4 text-green-500" /></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">{report.rankImprovement}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">목표 달성</CardTitle><CheckCircle2 className="w-4 h-4 text-blue-500" /></CardHeader><CardContent><div className="text-2xl font-bold text-blue-600">{report.goalAchievedCount}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">구매 증가</CardTitle><ShoppingCart className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">+{report.totalPurchaseIncrease.toLocaleString()}</div></CardContent></Card>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="font-semibold text-slate-700 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-slate-400" /> 상품별 상세</span>
              <span className="text-sm text-slate-500">총 {report.rows.length}건</span>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>상품명</TableHead>
                    <TableHead>키워드</TableHead>
                    <TableHead className="text-center">시작</TableHead>
                    <TableHead className="text-center">종료</TableHead>
                    <TableHead className="text-center">최고</TableHead>
                    <TableHead className="text-center">변동</TableHead>
                    <TableHead className="text-right">리뷰 증가</TableHead>
                    <TableHead className="text-right">구매 증가</TableHead>
                    <TableHead className="text-center">목표</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.length === 0 ? (
                    <TableRow><TableCell colSpan={9} className="text-center py-12 text-slate-500">해당 기간의 데이터가 없습니다.</TableCell></TableRow>
                  ) : (
                    report.rows.map((r) => (
                      <TableRow key={r.productId} className="hover:bg-slate-50/80">
                        <TableCell className="font-medium text-slate-900">{r.productName}</TableCell>
                        <TableCell className="text-slate-600">{r.keyword}</TableCell>
                        <TableCell className="text-center font-mono">{r.startRank != null ? r.startRank : "-"}</TableCell>
                        <TableCell className="text-center font-mono font-semibold">{r.endRank != null ? r.endRank : "-"}</TableCell>
                        <TableCell className="text-center font-mono text-blue-600">{r.bestRank != null ? r.bestRank : "-"}</TableCell>
                        <TableCell className="text-center">
                          {r.rankChange > 0 ? <span className="text-green-600 font-medium">+{r.rankChange}</span>
                            : r.rankChange < 0 ? <span className="text-red-600 font-medium">{r.rankChange}</span>
                            : <span className="text-slate-400">0</span>}
                        </TableCell>
                        <TableCell className="text-right text-green-600">+{r.reviewIncrease.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-green-600">+{r.purchaseIncrease.toLocaleString()}</TableCell>
                        <TableCell className="text-center">
                          {r.achieved ? <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-0">달성</Badge> : <span className="text-slate-400 text-sm">{r.targetRank}위</span>}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
