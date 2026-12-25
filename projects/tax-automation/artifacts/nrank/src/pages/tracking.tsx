import { useState, useRef } from "react";
import Papa from "papaparse";
import {
  useListNrankRankRecords,
  useListNrankKeywords,
  useRunNrankTracking,
  useUploadNrankRankRecords,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { RefreshCw, Upload as UploadIcon, Download, FileSpreadsheet, Loader2, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const RECORDS_KEY = ["/api/nrank/rank-records"];

const SAMPLE_CSV = `추적일자,상품코드,키워드,현재순위,리뷰수,구매수,가격
2026-06-07,NV1001,무선이어폰,5,1240,320,71100
2026-06-07,NV1002,무선이어폰,12,980,210,55000
2026-06-07,NV1010,캠핑의자,8,540,150,39000`;

type ParsedRow = { trackingDate: string; productCode: string; keyword: string; currentRank: number; reviewCount: number; purchaseCount: number; price: number };

export default function Tracking() {
  const { data: keywords } = useListNrankKeywords();
  const [filterKeyword, setFilterKeyword] = useState<string>("all");
  const [filterDate, setFilterDate] = useState<string>("");

  const { data: records, isLoading } = useListNrankRankRecords({
    keywordId: filterKeyword === "all" ? undefined : Number(filterKeyword),
    date: filterDate || undefined,
  });

  const runTracking = useRunNrankTracking();
  const uploadRecords = useUploadNrankRankRecords();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: RECORDS_KEY });
    queryClient.invalidateQueries({ queryKey: ["/api/nrank/products"] });
    queryClient.invalidateQueries({ queryKey: ["/api/nrank/automation-logs"] });
    queryClient.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/nrank/dashboard") });
  };

  const handleRun = () => {
    runTracking.mutate({ data: {} }, {
      onSuccess: (res) => {
        invalidateAll();
        toast({
          title: "순위 추적 완료",
          description: `${res.productCount}개 상품 추적 (성공 ${res.successCount} / 실패 ${res.failedCount}), 엔진: ${res.engine}`,
          className: "bg-green-50 border-green-200 text-green-900",
        });
      },
      onError: () => toast({ variant: "destructive", title: "순위 추적 실패", description: "잠시 후 다시 시도해주세요." }),
    });
  };

  const handleDownloadSample = () => {
    const blob = new Blob(["\uFEFF" + SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nrank_rank_template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    Papa.parse(selected, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const toInt = (v: string | undefined) => {
          const n = parseInt((v ?? "").replace(/,/g, "").trim(), 10);
          return Number.isFinite(n) ? n : 0;
        };
        const rows = results.data as Record<string, string>[];
        const valid: ParsedRow[] = [];
        let invalid = 0;
        for (const row of rows) {
          const productCode = (row["상품코드"] || "").trim();
          const trackingDate = (row["추적일자"] || "").trim();
          const rank = parseInt((row["현재순위"] ?? "").replace(/,/g, "").trim(), 10);
          if (!productCode || !trackingDate || !Number.isFinite(rank)) {
            if (productCode || trackingDate) invalid += 1;
            continue;
          }
          valid.push({
            trackingDate,
            productCode,
            keyword: (row["키워드"] || "").trim(),
            currentRank: rank,
            reviewCount: toInt(row["리뷰수"]),
            purchaseCount: toInt(row["구매수"]),
            price: toInt(row["가격"]),
          });
        }
        setParsedRows(valid);
        if (invalid > 0) {
          toast({ title: "일부 행을 건너뜀", description: `형식이 올바르지 않은 ${invalid}건은 제외되었습니다.` });
        }
      },
    });
  };

  const handleUpload = () => {
    if (!file || parsedRows.length === 0) return;
    uploadRecords.mutate({ data: { fileName: file.name, rows: parsedRows } }, {
      onSuccess: (res) => {
        invalidateAll();
        setFile(null);
        setParsedRows([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast({
          title: "업로드 완료",
          description: `저장 ${res.inserted}건, 상품 매칭 ${res.matched}건, 건너뜀 ${res.skipped}건`,
        });
      },
      onError: () => toast({ variant: "destructive", title: "업로드 실패", description: "CSV 형식을 확인해주세요." }),
    });
  };

  const handleDownloadRecords = () => {
    if (!records || records.length === 0) return;
    const csvData = records.map((r) => ({
      추적일자: r.trackingDate,
      상품명: r.productName,
      키워드: r.keyword,
      현재순위: r.currentRank ?? "순위권외",
      이전순위: r.previousRank ?? "-",
      순위변동: r.rankChange,
      리뷰수: r.reviewCount,
      리뷰증가: r.reviewIncrease,
      구매수: r.purchaseCount,
      구매증가: r.purchaseIncrease,
      가격: r.price,
      상태: r.status,
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nrank_records_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">순위 추적 내역</h1>
        <p className="text-slate-500 mt-1">자동 수집을 실행하거나 CSV로 직접 순위 데이터를 업로드합니다.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><RefreshCw className="w-5 h-5 text-primary" /> 자동 순위 수집</CardTitle>
            <CardDescription>등록된 모든 상품의 현재 노출 순위를 수집합니다. 수집 모듈은 실제 네이버 연동으로 교체할 수 있습니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleRun} disabled={runTracking.isPending} className="w-full bg-slate-900 hover:bg-slate-800">
              {runTracking.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
              지금 순위 추적 실행
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UploadIcon className="w-5 h-5 text-primary" /> CSV 업로드</CardTitle>
            <CardDescription>외부에서 수집한 순위 데이터를 업로드합니다. 상품코드로 매칭됩니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <input type="file" accept=".csv" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
              <Button variant="outline" className="flex-1" onClick={() => fileInputRef.current?.click()}>
                <FileSpreadsheet className="w-4 h-4 mr-2" /> {file ? file.name : "CSV 파일 선택"}
              </Button>
              <Button variant="ghost" size="icon" onClick={handleDownloadSample} title="샘플 양식 다운로드"><Download className="w-4 h-4" /></Button>
            </div>
            {parsedRows.length > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">{parsedRows.length}건 인식됨</span>
                <Button size="sm" onClick={handleUpload} disabled={uploadRecords.isPending}>
                  {uploadRecords.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadIcon className="w-4 h-4 mr-2" />}
                  업로드
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <Select value={filterKeyword} onValueChange={setFilterKeyword}>
              <SelectTrigger className="w-40 bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 키워드</SelectItem>
                {keywords?.map((k) => <SelectItem key={k.id} value={String(k.id)}>{k.keyword}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" className="w-44 bg-white" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
            {filterDate && <Button variant="ghost" size="sm" onClick={() => setFilterDate("")}>날짜 초기화</Button>}
          </div>
          <Button variant="outline" size="sm" onClick={handleDownloadRecords} disabled={!records || records.length === 0}>
            <Download className="w-4 h-4 mr-2" /> CSV 다운로드
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>추적일자</TableHead>
                <TableHead>상품명</TableHead>
                <TableHead>키워드</TableHead>
                <TableHead className="text-center">순위</TableHead>
                <TableHead className="text-center">변동</TableHead>
                <TableHead className="text-right">리뷰(증가)</TableHead>
                <TableHead className="text-right">구매(증가)</TableHead>
                <TableHead className="text-center">상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-slate-500">데이터를 불러오는 중입니다...</TableCell></TableRow>
              ) : !records || records.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-slate-500">추적 기록이 없습니다.</TableCell></TableRow>
              ) : (
                records.map((r) => (
                  <TableRow key={r.id} className="hover:bg-slate-50/80">
                    <TableCell className="text-slate-500 text-sm">{r.trackingDate}</TableCell>
                    <TableCell className="font-medium text-slate-900">{r.productName}</TableCell>
                    <TableCell className="text-slate-600">{r.keyword}</TableCell>
                    <TableCell className="text-center font-mono font-semibold">{r.currentRank != null ? `${r.currentRank}위` : "-"}</TableCell>
                    <TableCell className="text-center">
                      {r.rankChange > 0 ? <span className="text-green-600 font-medium">+{r.rankChange}</span>
                        : r.rankChange < 0 ? <span className="text-red-600 font-medium">{r.rankChange}</span>
                        : <span className="text-slate-400">0</span>}
                    </TableCell>
                    <TableCell className="text-right text-sm">{r.reviewCount.toLocaleString()} <span className="text-green-600">(+{r.reviewIncrease})</span></TableCell>
                    <TableCell className="text-right text-sm">{r.purchaseCount.toLocaleString()} <span className="text-green-600">(+{r.purchaseIncrease})</span></TableCell>
                    <TableCell className="text-center"><StatusBadge status={r.status} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
