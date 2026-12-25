import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListAdCampaigns, useCreateAdCampaign, useUpdateAdCampaign, useDeleteAdCampaign, getListAdCampaignsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Megaphone, MousePointerClick, Eye, DollarSign } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdsPage() {
  const { data: ads, isLoading } = useListAdCampaigns();
  const deleteMutation = useDeleteAdCampaign();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = (id: number) => {
    if (confirm("정말 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdCampaignsQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const getStatusColor = (status?: string | null) => {
    switch(status) {
      case '진행중': return 'bg-primary/20 text-primary-foreground';
      case '종료': return 'bg-gray-200 text-gray-800';
      case '대기': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // KPIs
  const totalImpressions = ads?.reduce((sum, ad) => sum + (ad.impressions || 0), 0) || 0;
  const totalClicks = ads?.reduce((sum, ad) => sum + (ad.clicks || 0), 0) || 0;
  const totalConversions = ads?.reduce((sum, ad) => sum + (ad.conversions || 0), 0) || 0;
  const totalRevenue = ads?.reduce((sum, ad) => sum + (ad.revenue || 0), 0) || 0;
  const avgCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : "0.00";

  // Chart data
  const chartData = ads?.map(ad => ({
    name: ad.campaignName.substring(0, 10) + '...',
    revenue: ad.revenue || 0,
    conversions: ad.conversions || 0
  })) || [];

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif text-primary">광고·마케팅 성과 관리</h2>
          <p className="text-muted-foreground mt-1 text-sm">타겟 고객군(피부 고민별) 마케팅 성과 모니터링</p>
        </div>
        <AdDialog />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-card">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">총 노출</p>
                <h3 className="text-2xl font-bold mt-1">{totalImpressions.toLocaleString()}</h3>
              </div>
              <Eye className="h-5 w-5 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-card">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">총 클릭 (CTR: {avgCtr}%)</p>
                <h3 className="text-2xl font-bold mt-1">{totalClicks.toLocaleString()}</h3>
              </div>
              <MousePointerClick className="h-5 w-5 text-orange-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-card">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">전환 수</p>
                <h3 className="text-2xl font-bold mt-1">{totalConversions.toLocaleString()}</h3>
              </div>
              <Megaphone className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-card">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">발생 매출</p>
                <h3 className="text-2xl font-bold mt-1 font-serif text-secondary-foreground">₩{totalRevenue.toLocaleString()}</h3>
              </div>
              <DollarSign className="h-5 w-5 text-secondary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border rounded-xl bg-card overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>캠페인명 (광고주)</TableHead>
                <TableHead>타겟 피부고민</TableHead>
                <TableHead className="text-right">노출/클릭</TableHead>
                <TableHead className="text-right">전환/매출</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground"><Skeleton className="h-full w-full" /></TableCell></TableRow>
              ) : ads?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground">등록된 캠페인이 없습니다.</TableCell></TableRow>
              ) : (
                ads?.map((ad) => (
                  <TableRow key={ad.id} className="hover:bg-muted/30">
                    <TableCell>
                      <div className="font-medium font-serif text-sm">{ad.campaignName}</div>
                      <div className="text-xs text-muted-foreground">{ad.advertiser || '자사 광고'}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal text-xs">{ad.targetSkinConcern || '전체'}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="text-sm">{ad.impressions?.toLocaleString() || 0}</div>
                      <div className="text-xs text-muted-foreground">{ad.clicks?.toLocaleString() || 0} clicks</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="text-sm font-medium">{ad.conversions?.toLocaleString() || 0}건</div>
                      <div className="text-xs text-primary font-medium">₩{ad.revenue?.toLocaleString() || 0}</div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(ad.status)} border-transparent font-normal`}>
                        {ad.status || '대기'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <AdDialog ad={ad} />
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(ad.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Card className="border-none shadow-sm h-[400px]">
          <CardHeader>
            <CardTitle className="font-serif text-lg">캠페인별 매출 기여도</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={chartData} margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" fontSize={10} tickFormatter={val => `₩${val/10000}만`} />
                <YAxis dataKey="name" type="category" fontSize={10} width={80} />
                <Tooltip formatter={(val: number) => `₩${val.toLocaleString()}`} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                <Bar dataKey="revenue" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AdDialog({ ad }: { ad?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateAdCampaign();
  const updateMutation = useUpdateAdCampaign();
  
  const isEdit = !!ad;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      campaignName: formData.get("campaignName"),
      advertiser: formData.get("advertiser"),
      targetSkinConcern: formData.get("targetSkinConcern"),
      impressions: numOrUndefined(formData.get("impressions")),
      clicks: numOrUndefined(formData.get("clicks")),
      conversions: numOrUndefined(formData.get("conversions")),
      cpc: numOrUndefined(formData.get("cpc")),
      cpm: numOrUndefined(formData.get("cpm")),
      revenue: numOrUndefined(formData.get("revenue")),
      status: formData.get("status"),
    };

    if (isEdit) {
      updateMutation.mutate({ id: ad.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdCampaignsQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAdCampaignsQueryKey() });
          setOpen(false);
          toast({ title: "생성 완료" });
        }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
        ) : (
          <Button className="bg-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" /> 캠페인 등록</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '캠페인 수정' : '신규 캠페인 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>캠페인명 *</Label>
              <Input name="campaignName" defaultValue={ad?.campaignName} required />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>광고주</Label>
              <Input name="advertiser" defaultValue={ad?.advertiser} placeholder="비워두면 자사 광고" />
            </div>
            
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>타겟 피부 고민</Label>
              <Input name="targetSkinConcern" defaultValue={ad?.targetSkinConcern} placeholder="ex) 트러블, 미백" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>상태</Label>
              <Select name="status" defaultValue={ad?.status || "대기"}>
                <SelectTrigger><SelectValue placeholder="상태 선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="대기">대기</SelectItem>
                  <SelectItem value="진행중">진행중</SelectItem>
                  <SelectItem value="종료">종료</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 border-t pt-4 mt-2">
              <h4 className="font-serif text-sm font-medium text-primary mb-4">성과 데이터</h4>
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>노출 (Impressions)</Label>
              <Input type="number" name="impressions" defaultValue={ad?.impressions || 0} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>클릭 (Clicks)</Label>
              <Input type="number" name="clicks" defaultValue={ad?.clicks || 0} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>전환 (Conversions)</Label>
              <Input type="number" name="conversions" defaultValue={ad?.conversions || 0} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>발생 매출 (₩)</Label>
              <Input type="number" name="revenue" defaultValue={ad?.revenue || 0} />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>CPC (클릭당 비용)</Label>
              <Input type="number" name="cpc" defaultValue={ad?.cpc || 0} />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>CPM (1000회 노출 비용)</Label>
              <Input type="number" name="cpm" defaultValue={ad?.cpm || 0} />
            </div>
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button type="submit" className="bg-primary">{isEdit ? '수정' : '등록'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
