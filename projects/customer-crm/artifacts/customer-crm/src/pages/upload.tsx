import { useState } from "react";
import { useListUploadLogs, usePreviewUpload, useCommitUpload } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload as UploadIcon, FileSpreadsheet } from "lucide-react";
import Papa from "papaparse";

export default function Upload() {
  const { toast } = useToast();
  const { data: logs } = useListUploadLogs();
  const [file, setFile] = useState<File | null>(null);
  
  const previewUpload = usePreviewUpload({
    mutation: {
      onError: () => toast({ title: "미리보기 실패", variant: "destructive" })
    }
  });

  const commitUpload = useCommitUpload({
    mutation: {
      onSuccess: () => {
        toast({ title: "등록 완료" });
        setFile(null);
        previewUpload.reset();
      },
      onError: () => toast({ title: "등록 실패", variant: "destructive" })
    }
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFile(file);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data.map((row: any) => ({
          name: row["이름"],
          phone: row["연락처"],
          email: row["이메일"],
          region: row["지역"],
          source: row["유입경로"],
          interestProduct: row["관심상품"],
          inquiryContent: row["문의내용"],
          privacyConsent: row["개인정보동의"],
          marketingConsent: row["마케팅동의"],
          manager: row["담당자"]
        }));

        previewUpload.mutate({ data: { fileName: file.name, rows } });
      }
    });
  };

  const downloadSample = () => {
    const headers = "이름,연락처,이메일,지역,유입경로,관심상품,문의내용,개인정보동의,마케팅동의,담당자\n";
    const sample = "홍길동,010-1234-5678,hong@example.com,서울,블로그,상품A,문의입니다,Y,N,김영업\n";
    const bom = "\uFEFF";
    const blob = new Blob([bom + headers + sample], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `sample_template.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">일괄 등록</h2>
        <Button variant="outline" onClick={downloadSample}>
          <FileSpreadsheet className="mr-2 h-4 w-4" /> 샘플 CSV 다운로드
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>CSV/Excel 업로드</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-12 text-center hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".csv"
                onChange={handleFileUpload}
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <UploadIcon className="h-10 w-10 text-slate-400 mb-4" />
                <span className="text-sm font-medium">클릭하여 파일 선택</span>
                <span className="text-xs text-slate-500 mt-1">.csv 파일만 지원됩니다</span>
              </label>
            </div>

            {previewUpload.data && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium text-sm">업로드 미리보기 요약</h3>
                  <Button 
                    onClick={() => commitUpload.mutate({ data: { fileName: file?.name, rows: previewUpload.variables?.data.rows || [] }})}
                    disabled={commitUpload.isPending}
                  >
                    {commitUpload.isPending ? "등록 중..." : `${previewUpload.data.newCount}건 신규 등록하기`}
                  </Button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-sm">
                  <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded">
                    <div className="text-slate-500 text-xs">총 업로드</div>
                    <div className="font-bold">{previewUpload.data.total}</div>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 p-2 rounded">
                    <div className="text-xs opacity-80">신규 등록</div>
                    <div className="font-bold">{previewUpload.data.newCount}</div>
                  </div>
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 p-2 rounded">
                    <div className="text-xs opacity-80">중복 제외</div>
                    <div className="font-bold">{previewUpload.data.duplicateCount}</div>
                  </div>
                  <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 p-2 rounded">
                    <div className="text-xs opacity-80">오류</div>
                    <div className="font-bold">{previewUpload.data.errorCount}</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>최근 업로드 이력</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>파일명</TableHead>
                  <TableHead>일시</TableHead>
                  <TableHead className="text-right">결과</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{log.fileName}</TableCell>
                    <TableCell className="text-slate-500 text-sm">{new Date(log.uploadedAt).toLocaleString()}</TableCell>
                    <TableCell className="text-right text-sm">
                      <span className="text-green-600 font-medium">{log.successCount}</span> 성공 / {log.totalCount} 총건
                    </TableCell>
                  </TableRow>
                ))}
                {!logs?.length && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-slate-500 h-24">
                      업로드 이력이 없습니다.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
