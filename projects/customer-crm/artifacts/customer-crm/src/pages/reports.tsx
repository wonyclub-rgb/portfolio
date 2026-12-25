import { useGetReports } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";

const COLORS = ['#1e3a8a', '#3b82f6', '#93c5fd', '#1e40af', '#60a5fa'];

export default function Reports() {
  const { data: reports, isLoading } = useGetReports();

  if (isLoading || !reports) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">리포트</h2>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" /> CSV 다운로드
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">계약 완료율</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{reports.contractCompletionRate.toFixed(1)}%</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">상담 전환율</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{reports.consultationConversionRate.toFixed(1)}%</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">마케팅 동의율</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{reports.marketingConsentRate.toFixed(1)}%</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">개인정보 동의율</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{reports.privacyConsentRate.toFixed(1)}%</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>월별 신규 고객</CardTitle></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports.monthlyNew}>
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="count" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>유입 경로</CardTitle></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={reports.bySource} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {reports.bySource.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}