import React, { useState } from "react";
import { useGetMonthlyReport, useListCustomers } from "@workspace/api-client-react";
import { format } from "date-fns";
import Papa from "papaparse";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Download, Loader2, FileText, TrendingUp, Clock, CheckCircle } from "lucide-react";
import { formatCurrency, formatNumber, formatTime } from "@/lib/format";

const COLORS = ['#1e40af', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#eff6ff', '#e2e8f0'];

export default function Reports() {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));

  const { data: customers } = useListCustomers();
  const { data: report, isLoading } = useGetMonthlyReport(
    { 
      customerId: selectedCustomerId && selectedCustomerId !== "all" ? parseInt(selectedCustomerId, 10) : undefined, 
      month: selectedMonth 
    },
    { query: { enabled: true, queryKey: ["/api/reports", selectedCustomerId, selectedMonth] } }
  );

  const handleExportCSV = () => {
    if (!report || !report.accounts) return;
    
    const csvData = report.accounts.map(acc => ({
      '계정과목': acc.account,
      '건수': acc.count,
      '사용금액': acc.amount
    }));

    const summaryRow = {
      '계정과목': '합계',
      '건수': report.accounts.reduce((sum, a) => sum + a.count, 0),
      '사용금액': report.totalAmount
    };

    const csv = Papa.unparse([...csvData, summaryRow]);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `monthly_report_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">월별 리포트</h1>
          <p className="text-slate-500 mt-1">고객사별 월간 결산 현황 및 통계를 확인합니다.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
            <SelectTrigger className="w-[200px] bg-white">
              <SelectValue placeholder="고객사 선택 (전체)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 고객사</SelectItem>
              {customers?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-[150px] bg-white"
          />
          <Button variant="outline" onClick={handleExportCSV} disabled={!report || report.accounts.length === 0} className="bg-white">
            <Download className="w-4 h-4 mr-2" /> CSV 다운로드
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !report ? (
        <div className="text-center py-20 text-slate-500">데이터를 불러올 수 없습니다.</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="shadow-sm border-slate-200">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">총 사용금액</p>
                    <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(report.totalAmount)}</h3>
                  </div>
                  <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><FileText className="w-5 h-5" /></div>
                </div>
                <div className="mt-4 flex gap-4 text-xs text-slate-500">
                  <div>공급가액: {formatCurrency(report.totalSupply)}</div>
                  <div>부가세: {formatCurrency(report.totalVat)}</div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">검토 상태</p>
                    <h3 className="text-2xl font-bold text-slate-900">{formatNumber(report.confirmedCount)} <span className="text-lg text-slate-400 font-normal">/ {formatNumber(report.confirmedCount + report.reviewCount)}건</span></h3>
                  </div>
                  <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><CheckCircle className="w-5 h-5" /></div>
                </div>
                <div className="mt-4 text-xs text-amber-600 font-medium bg-amber-50 px-2 py-1 rounded-md inline-block">
                  검토 필요: {formatNumber(report.reviewCount)}건
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">자동화 처리율</p>
                    <h3 className="text-2xl font-bold text-slate-900">{report.automationRate}%</h3>
                  </div>
                  <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><TrendingUp className="w-5 h-5" /></div>
                </div>
                <div className="mt-4 text-xs text-slate-500">
                  AI 자동분개 성공률
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">업무 절감 시간</p>
                    <h3 className="text-2xl font-bold text-slate-900">{formatTime(report.savedMinutes)}</h3>
                  </div>
                  <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><Clock className="w-5 h-5" /></div>
                </div>
                <div className="mt-4 text-xs text-slate-500">
                  수동 입력 대비 절감된 예상 시간
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle>계정과목 비중</CardTitle>
                <CardDescription>이번 달 지출 계정 분포</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {report.accounts.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={report.accounts}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="amount"
                        nameKey="account"
                      >
                        {report.accounts.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400">데이터 없음</div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle>계정과목별 상세</CardTitle>
                <CardDescription>금액 기준 내림차순 정렬</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead>순위</TableHead>
                        <TableHead>계정과목</TableHead>
                        <TableHead className="text-right">건수</TableHead>
                        <TableHead className="text-right">사용금액</TableHead>
                        <TableHead className="text-right">비중</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.accounts.length > 0 ? (
                        report.accounts.map((acc, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="text-slate-500 font-medium">{idx + 1}</TableCell>
                            <TableCell className="font-medium text-slate-900">{acc.account}</TableCell>
                            <TableCell className="text-right text-slate-600">{formatNumber(acc.count)}건</TableCell>
                            <TableCell className="text-right font-mono font-medium">{formatCurrency(acc.amount)}</TableCell>
                            <TableCell className="text-right text-slate-500">
                              {((acc.amount / report.totalAmount) * 100).toFixed(1)}%
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-slate-500">데이터가 없습니다.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
