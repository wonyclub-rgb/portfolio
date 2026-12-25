import { useState, useRef } from "react";
import { useListCustomers, useGetCustomerReport, getGetCustomerReportQueryKey } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Printer, Download, User } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function ReportsPage() {
  const { data: customers } = useListCustomers();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");

  const id = selectedCustomerId ? parseInt(selectedCustomerId) : 0;
  const { data: report, isLoading } = useGetCustomerReport(id, { 
    query: { enabled: !!id, queryKey: getGetCustomerReportQueryKey(id) } 
  });

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    if (!report) return;
    
    // Build a simple CSV representation of the report
    let csv = "AI Cosmetic Lab - 맞춤형 화장품 리포트\n\n";
    
    csv += "[고객 프로필]\n";
    csv += `이름,${report.customer.name}\n`;
    csv += `피부 타입,${report.customer.skinType}\n`;
    csv += `피부 고민,"${report.customer.skinConcerns?.join(', ')}"\n`;
    csv += `민감도,${report.customer.sensitivity}\n\n`;
    
    if (report.analysis) {
      csv += "[분석 결과]\n";
      csv += `종합 점수,${report.analysis.overallScore}\n`;
      csv += `수분,${report.analysis.moistureScore}\n`;
      csv += `진정,${report.analysis.soothingScore}\n`;
      csv += `탄력,${report.analysis.elasticityScore}\n`;
      csv += `추천 제형,${report.analysis.recommendedProductType}\n\n`;
    }
    
    if (report.formulas && report.formulas.length > 0) {
      csv += "[추천 소재 조합]\n";
      report.formulas.forEach(f => {
        csv += `${f.formulaName},${f.productType},"주요 원료: ${f.mainIngredients?.join(', ')}"\n`;
      });
      csv += "\n";
    }

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' }); // \uFEFF for Excel UTF-8 BOM
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${report.customer.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chartData = report?.analysis ? [
    { subject: '보습', A: report.analysis.moistureScore || 0 },
    { subject: '진정', A: report.analysis.soothingScore || 0 },
    { subject: '탄력', A: report.analysis.elasticityScore || 0 },
    { subject: '장벽', A: report.analysis.barrierScore || 0 },
    { subject: '미백', A: report.analysis.brighteningScore || 0 },
    { subject: '트러블', A: report.analysis.troubleScore || 0 },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Hide controls when printing */}
      <div className="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-serif text-primary">고객 리포트</h2>
          <p className="text-muted-foreground mt-1 text-sm">고객에게 제공할 맞춤형 화장품 분석 및 처방 결과 리포트</p>
        </div>
        
        <div className="flex flex-wrap gap-2 items-center">
          <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
            <SelectTrigger className="w-[200px] bg-card">
              <SelectValue placeholder="고객 선택" />
            </SelectTrigger>
            <SelectContent>
              {customers?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={handlePrint} disabled={!report}>
            <Printer className="mr-2 h-4 w-4" /> 인쇄 / PDF
          </Button>
          <Button variant="outline" onClick={handleDownloadCsv} disabled={!report}>
            <Download className="mr-2 h-4 w-4" /> CSV 다운로드
          </Button>
        </div>
      </div>

      {!selectedCustomerId ? (
        <Card className="border-none shadow-sm flex flex-col items-center justify-center h-[500px] text-muted-foreground print:hidden">
          <User className="h-16 w-16 opacity-20 mb-4" />
          <p>고객을 선택하여 리포트를 확인하세요.</p>
        </Card>
      ) : isLoading ? (
        <div className="h-[500px] flex items-center justify-center print:hidden">로딩 중...</div>
      ) : report ? (
        <div ref={printRef} className="report-print-root print:m-0 print:p-0 bg-white p-8 md:p-12 shadow-sm border max-w-4xl mx-auto rounded-xl">
          {/* Print Header */}
          <div className="text-center mb-10 pb-6 border-b-2 border-primary">
            <h1 className="text-3xl font-serif text-primary font-bold mb-2">AI 맞춤형 화장품 솔루션 리포트</h1>
            <p className="text-muted-foreground">Premium Personalized Cosmetic Report</p>
          </div>

          {/* 1. Customer Profile */}
          <section className="mb-10">
            <h2 className="text-xl font-serif font-bold text-primary mb-4 flex items-center">
              <span className="bg-secondary text-secondary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm mr-2">1</span>
              고객 프로필 & 피부 상태 경향
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4 text-sm bg-gray-50 p-6 rounded-lg">
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">이름</span><span className="font-medium">{report.customer.name} 님</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">피부 타입</span><span className="font-medium">{report.customer.skinType}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">민감도</span><span className="font-medium text-destructive">{report.customer.sensitivity}</span></div>
                <div>
                  <span className="text-muted-foreground block mb-2">주요 피부 고민</span>
                  <div className="flex flex-wrap gap-1">
                    {report.customer.skinConcerns?.map(sc => <Badge key={sc} variant="outline" className="bg-white">{sc}</Badge>)}
                  </div>
                </div>
              </div>
              
              <div className="h-64 flex items-center justify-center">
                {report.analysis ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                      <PolarGrid stroke="#e5e7eb" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: "#374151", fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="피부 상태" dataKey="A" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.2} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-muted-foreground text-sm">분석 데이터가 없습니다.</div>
                )}
              </div>
            </div>
            
            {report.analysis?.lifestyleComment && (
              <div className="mt-6 p-4 border-l-4 border-secondary bg-secondary/5 text-sm leading-relaxed text-gray-700">
                {report.analysis.lifestyleComment}
              </div>
            )}
          </section>

          {/* 2. Formulation Recommendation */}
          <section className="mb-10">
            <h2 className="text-xl font-serif font-bold text-primary mb-4 flex items-center">
              <span className="bg-secondary text-secondary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm mr-2">2</span>
              맞춤형 화장품 추천
            </h2>
            
            {report.formulas && report.formulas.length > 0 ? (
              <div className="space-y-6">
                {report.formulas.map(formula => (
                  <div key={formula.id} className="border border-primary/20 rounded-lg p-6 bg-white shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-none mb-2">{formula.productType}</Badge>
                        <h3 className="text-lg font-serif font-bold">{formula.formulaName}</h3>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">적합도</div>
                        <div className="font-bold text-primary text-lg">{formula.suitabilityScore}%</div>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <div className="text-sm font-medium mb-2">추천 핵심 원료</div>
                      <div className="flex flex-wrap gap-2">
                        {formula.mainIngredients?.map(i => <Badge key={i} variant="secondary" className="font-normal">{i}</Badge>)}
                      </div>
                    </div>
                    
                    {formula.reason && (
                      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">{formula.reason}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8 border border-dashed text-muted-foreground rounded-lg">추천된 화장품 조합이 없습니다.</div>
            )}
          </section>

          {/* 3. Lifestyle Tips (Compliance friendly) */}
          <section>
            <h2 className="text-xl font-serif font-bold text-primary mb-4 flex items-center">
              <span className="bg-secondary text-secondary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm mr-2">3</span>
              피부 관리를 위한 생활 습관 가이드
            </h2>
            <div className="bg-primary text-primary-foreground p-6 rounded-lg">
              <ul className="space-y-3">
                {report.lifestyleTips && report.lifestyleTips.length > 0 ? (
                  report.lifestyleTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start">
                      <span className="mr-2 mt-0.5 opacity-70">•</span>
                      <span className="text-sm leading-relaxed">{tip}</span>
                    </li>
                  ))
                ) : (
                  <>
                    <li className="flex items-start"><span className="mr-2 mt-0.5 opacity-70">•</span><span className="text-sm">적절한 수분 섭취는 피부 보습 유지에 도움이 됩니다.</span></li>
                    <li className="flex items-start"><span className="mr-2 mt-0.5 opacity-70">•</span><span className="text-sm">자외선 차단제를 매일 사용하여 환경 요인으로부터 피부를 보호하세요.</span></li>
                    <li className="flex items-start"><span className="mr-2 mt-0.5 opacity-70">•</span><span className="text-sm">충분한 수면은 피부 컨디션 회복에 긍정적인 영향을 미칩니다.</span></li>
                  </>
                )}
              </ul>
              <div className="mt-6 pt-4 border-t border-primary-foreground/20 text-xs opacity-70">
                * 본 리포트는 화장품 선택을 위한 참고용으로 제공되며, 의학적 진단이나 치료를 대신하지 않습니다.
              </div>
            </div>
          </section>
        </div>
      ) : null}
      
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * { visibility: hidden; }
          .print\\:hidden { display: none !important; }
          .print\\:m-0 { margin: 0 !important; }
          .print\\:p-0 { padding: 0 !important; }
          .report-print-root, .report-print-root * { visibility: visible; }
          .report-print-root { position: absolute; left: 0; top: 0; width: 100%; max-width: none; box-shadow: none; border: none; }
        }
      `}} />
    </div>
  );
}
