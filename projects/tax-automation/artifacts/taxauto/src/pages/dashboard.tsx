import React from "react";
import { useGetDashboardSummary, useGetMonthlyCost, useGetAccountBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, formatCurrency, formatTime } from "@/lib/format";
import { Users, CreditCard, CheckCircle2, AlertTriangle, Calculator, Clock, LineChart as LineChartIcon } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from "recharts";

const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: monthlyCost, isLoading: isCostLoading } = useGetMonthlyCost();
  const { data: accountBreakdown, isLoading: isBreakdownLoading } = useGetAccountBreakdown();

  const kpis = [
    { title: "등록 고객사 수", value: summary?.customerCount ? formatNumber(summary.customerCount) : "-", icon: Users, desc: "전체 활성 고객사" },
    { title: "이번 달 거래 건수", value: summary?.monthlyTxCount ? formatNumber(summary.monthlyTxCount) : "-", icon: CreditCard, desc: "업로드된 카드 거래" },
    { title: "자동분개 완료", value: summary?.autoJournalCount ? formatNumber(summary.autoJournalCount) : "-", icon: CheckCircle2, desc: "AI 처리 완료 건" },
    { title: "검토 필요 거래", value: summary?.needsReviewCount ? formatNumber(summary.needsReviewCount) : "-", icon: AlertTriangle, desc: "수동 검토 대기", alert: summary?.needsReviewCount ? summary.needsReviewCount > 0 : false },
    { title: "예상 매입세액", value: summary?.estimatedInputVat ? formatCurrency(summary.estimatedInputVat) : "-", icon: Calculator, desc: "이번 달 누적 세액" },
    { title: "업무 절감 시간", value: summary?.savedMinutes ? formatTime(summary.savedMinutes) : "-", icon: Clock, desc: "AI 자동화를 통해" },
  ];

  if (isSummaryLoading || isCostLoading || isBreakdownLoading) {
    return <div className="flex items-center justify-center h-full"><span className="text-muted-foreground">데이터를 불러오는 중입니다...</span></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">대시보드</h1>
          <p className="text-slate-500 mt-1">자동화된 세무/회계 지표를 한눈에 확인하세요.</p>
        </div>
        <div className="bg-primary/10 text-primary px-4 py-2 rounded-full font-semibold flex items-center gap-2">
          <LineChartIcon className="w-5 h-5" />
          <span>자동화율 {summary?.automationRate ?? 0}% 달성</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {kpis.map((kpi, idx) => (
          <Card key={idx} className={`shadow-sm border-slate-200 transition-all hover:shadow-md ${kpi.alert ? 'border-amber-200 bg-amber-50/30' : ''}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">{kpi.title}</CardTitle>
              <kpi.icon className={`w-5 h-5 ${kpi.alert ? 'text-amber-500' : 'text-primary'}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{kpi.value}</div>
              <p className="text-xs text-slate-500 mt-1">{kpi.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>월별 비용 추이</CardTitle>
            <CardDescription>최근 6개월간 처리된 총 사용금액</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {monthlyCost && monthlyCost.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyCost} margin={{ top: 5, right: 20, bottom: 5, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <YAxis tickFormatter={(val) => `₩${(val/10000).toFixed(0)}만`} axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), "비용"]}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">데이터가 없습니다</div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>계정과목별 분류</CardTitle>
            <CardDescription>가장 많이 발생한 계정과목 현황</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {accountBreakdown && accountBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accountBreakdown} margin={{ top: 5, right: 20, bottom: 5, left: 20 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="account" type="category" axisLine={false} tickLine={false} width={100} tick={{fill: '#64748b', fontSize: 13}} />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), "금액"]}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                    {accountBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">데이터가 없습니다</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
