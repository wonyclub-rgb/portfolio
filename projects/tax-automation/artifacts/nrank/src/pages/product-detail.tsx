import { useParams, Link } from "wouter";
import { useGetNrankProductDetail } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { ArrowLeft, ExternalLink, Trophy, TrendingDown, BarChart3, MessageSquare, ShoppingCart, CheckCircle2, XCircle } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

function chartDate(d: string) {
  try { return format(new Date(d), "MM/dd"); } catch { return d; }
}

export default function ProductDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data, isLoading } = useGetNrankProductDetail(id);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-24 w-full" /><Skeleton className="h-72 w-full" /></div>;
  }
  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/products"><Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-2" /> 상품 목록</Button></Link>
        <div className="text-slate-500">상품 정보를 불러오지 못했습니다.</div>
      </div>
    );
  }

  const { product } = data;
  const rankData = data.rankHistory.map((p) => ({ date: chartDate(p.date), rank: p.rank }));
  const reviewData = data.reviewHistory.map((p) => ({ date: chartDate(p.date), value: p.value }));
  const purchaseData = data.purchaseHistory.map((p) => ({ date: chartDate(p.date), value: p.value }));
  const priceData = data.priceHistory.map((p) => ({ date: chartDate(p.date), value: p.value }));

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/products"><Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button></Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{product.productName}</h1>
              <StatusBadge status={product.status} />
            </div>
            <p className="text-slate-500 mt-1 text-sm">{product.sellerName || "-"} · 기준 키워드 "{product.baseKeyword}"</p>
          </div>
        </div>
        {product.productUrl && (
          <a href={product.productUrl} target="_blank" rel="noreferrer">
            <Button variant="outline"><ExternalLink className="w-4 h-4 mr-2" /> 상품 페이지</Button>
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">현재 순위</CardTitle><BarChart3 className="w-4 h-4 text-primary" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">{product.currentRank != null ? `${product.currentRank}위` : "-"}</div></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">최고 순위</CardTitle><Trophy className="w-4 h-4 text-blue-500" /></CardHeader><CardContent><div className="text-2xl font-bold text-blue-600">{data.bestRank != null ? `${data.bestRank}위` : "-"}</div></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">최저 순위</CardTitle><TrendingDown className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-700">{data.worstRank != null ? `${data.worstRank}위` : "-"}</div></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">평균 순위</CardTitle><BarChart3 className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-700">{data.avgRank != null ? data.avgRank.toFixed(1) : "-"}</div></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">리뷰 증가</CardTitle><MessageSquare className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">+{data.totalReviewIncrease.toLocaleString()}</div></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-xs font-medium text-slate-500">구매 증가</CardTitle><ShoppingCart className="w-4 h-4 text-slate-400" /></CardHeader><CardContent><div className="text-2xl font-bold text-slate-900">+{data.totalPurchaseIncrease.toLocaleString()}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">노출 순위 추이</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={rankData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis reversed allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} width={40} />
              <Tooltip formatter={(v) => [`${v}위`, "순위"]} />
              <Line type="monotone" dataKey="rank" stroke="#2563eb" strokeWidth={2} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-xs text-slate-400 mt-2">위쪽일수록 상위 노출(낮은 순위)입니다.</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">리뷰 수 추이</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={reviewData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} /><YAxis tick={{ fontSize: 11, fill: "#64748b" }} width={40} /><Tooltip /><Bar dataKey="value" fill="#60a5fa" radius={[3, 3, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">구매 건수 추이</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={purchaseData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} /><YAxis tick={{ fontSize: 11, fill: "#64748b" }} width={40} /><Tooltip /><Bar dataKey="value" fill="#34d399" radius={[3, 3, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">가격 추이</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={priceData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} /><YAxis tick={{ fontSize: 11, fill: "#64748b" }} width={56} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} /><Tooltip formatter={(v) => [`${Number(v).toLocaleString()}원`, "가격"]} /><Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} dot={false} /></LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">키워드별 노출 순위</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.keywordRankings.length === 0 ? (
            <p className="text-slate-500 text-sm">연결된 키워드 순위 정보가 없습니다.</p>
          ) : (
            data.keywordRankings.map((kr) => (
              <div key={kr.keyword} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <div className="flex items-center gap-2">
                  {kr.achieved ? <CheckCircle2 className="w-4 h-4 text-blue-500" /> : <XCircle className="w-4 h-4 text-slate-300" />}
                  <span className="font-medium text-slate-700">{kr.keyword}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-slate-500">목표 {kr.targetRank}위</span>
                  <span className="font-mono font-semibold text-slate-900">{kr.currentRank != null ? `${kr.currentRank}위` : "순위권외"}</span>
                  {kr.achieved && <span className="text-blue-600 font-medium">목표달성</span>}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
