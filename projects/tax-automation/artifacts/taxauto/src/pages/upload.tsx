import React, { useState, useRef } from "react";
import { useLocation } from "wouter";
import Papa from "papaparse";
import { useListCustomers, useUploadTransactions, useAnalyzeTransactions } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload as UploadIcon, FileSpreadsheet, Download, CheckCircle2, Bot, ArrowRight, Loader2 } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

const SAMPLE_CSV = `거래일자,가맹점명,사용금액,부가세,결제카드,사용자,메모
2026-05-01,쿠팡,120000,10909,신한카드,김대표,사무용품
2026-05-02,스타벅스,18500,1681,국민카드,이과장,미팅
2026-05-03,SK주유소,85000,7727,현대카드,박부장,차량유류
2026-05-04,네이버클라우드,330000,30000,신한카드,김대표,서버비
2026-05-05,배달의민족,62000,5636,국민카드,이과장,야근식대`;

export default function Upload() {
  const [, setLocation] = useLocation();
  const { data: customers } = useListCustomers();
  const uploadTx = useUploadTransactions();
  const analyzeTx = useAnalyzeTransactions();
  const { toast } = useToast();
  
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [isUploaded, setIsUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'taxauto_sample_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setIsUploaded(false);
    
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const mapped = results.data.map((row: any) => ({
          txDate: row['거래일자'] || '',
          merchant: row['가맹점명'] || '',
          amount: parseInt(row['사용금액'] || '0', 10),
          vat: parseInt(row['부가세'] || '0', 10),
          card: row['결제카드'] || '',
          cardUser: row['사용자'] || '',
          memo: row['메모'] || ''
        }));
        setParsedRows(mapped);
      }
    });
  };

  const handleUpload = () => {
    if (!selectedCustomerId || !file || parsedRows.length === 0) return;
    
    uploadTx.mutate({
      data: {
        customerId: parseInt(selectedCustomerId, 10),
        fileName: file.name,
        rows: parsedRows
      }
    }, {
      onSuccess: () => {
        setIsUploaded(true);
        toast({
          title: "업로드 성공",
          description: `${parsedRows.length}건의 거래내역이 업로드되었습니다.`,
        });
      }
    });
  };

  const handleAnalyze = () => {
    if (!selectedCustomerId) return;
    
    analyzeTx.mutate({
      data: { customerId: parseInt(selectedCustomerId, 10) }
    }, {
      onSuccess: () => {
        toast({
          title: "자동분개 완료",
          description: "AI 자동분개 결과가 생성되었습니다.",
          className: "bg-green-50 border-green-200 text-green-900"
        });
        setLocation("/journal");
      }
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">거래내역 업로드</h1>
        <p className="text-slate-500 mt-1">카드사에서 다운로드받은 CSV 엑셀 파일을 업로드하여 AI 자동분개를 시작하세요.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>고객사 선택</CardTitle>
            <CardDescription>업로드할 고객사를 선택하세요</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="고객사 선택..." />
              </SelectTrigger>
              <SelectContent>
                {customers?.map(c => (
                  <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="mt-8">
              <Button variant="outline" className="w-full text-slate-600" onClick={handleDownloadSample}>
                <Download className="w-4 h-4 mr-2" /> 샘플 양식 다운로드
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 shadow-sm border-slate-200 relative overflow-hidden">
          {isUploaded && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 animate-in zoom-in-95">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">업로드 완료!</h3>
              <p className="text-slate-500 text-center mb-6 max-w-sm">
                거래내역이 성공적으로 저장되었습니다. 이제 AI 엔진을 통해 자동으로 계정과목을 분류할 수 있습니다.
              </p>
              <Button 
                size="lg" 
                className="w-full max-w-xs text-lg font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 group"
                onClick={handleAnalyze}
                disabled={analyzeTx.isPending}
              >
                {analyzeTx.isPending ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <Bot className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                )}
                AI 자동분개 실행
                {!analyzeTx.isPending && <ArrowRight className="w-5 h-5 ml-2 opacity-70" />}
              </Button>
            </div>
          )}
          
          <CardHeader>
            <CardTitle>파일 업로드</CardTitle>
            <CardDescription>CSV 파일을 드래그하거나 클릭하여 업로드하세요</CardDescription>
          </CardHeader>
          <CardContent>
            <div 
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors
                ${file ? 'border-primary bg-primary/5' : 'border-slate-300 hover:border-primary/50 hover:bg-slate-50 cursor-pointer'}
              `}
              onClick={() => !file && fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                accept=".csv" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              
              {file ? (
                <div className="flex flex-col items-center">
                  <FileSpreadsheet className="w-12 h-12 text-primary mb-3" />
                  <p className="font-semibold text-slate-900">{file.name}</p>
                  <p className="text-sm text-slate-500 mt-1">총 {parsedRows.length}건 인식됨</p>
                  <Button variant="ghost" size="sm" className="mt-4 text-slate-500" onClick={(e) => { e.stopPropagation(); setFile(null); setParsedRows([]); }}>
                    다른 파일 선택
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                    <UploadIcon className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="font-medium text-slate-700">여기를 클릭하여 파일 선택</p>
                  <p className="text-sm text-slate-500 mt-1">.csv 파일만 지원됩니다</p>
                </div>
              )}
            </div>

            {parsedRows.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-slate-700 mb-3">미리보기 (상위 3건)</h4>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="text-xs">거래일자</TableHead>
                        <TableHead className="text-xs">가맹점명</TableHead>
                        <TableHead className="text-xs text-right">금액</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedRows.slice(0, 3).map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-xs">{row.txDate}</TableCell>
                          <TableCell className="text-xs font-medium">{row.merchant}</TableCell>
                          <TableCell className="text-xs text-right font-mono">{formatCurrency(row.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="bg-slate-50/80 border-t border-slate-100 py-4 flex justify-end">
            <Button 
              onClick={handleUpload} 
              disabled={!selectedCustomerId || !file || parsedRows.length === 0 || uploadTx.isPending}
              className="bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
            >
              {uploadTx.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadIcon className="w-4 h-4 mr-2" />}
              업로드
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
