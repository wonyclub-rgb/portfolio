import { useState } from "react";
import { numOrUndefined } from "@/lib/utils";
import { useListCustomers, useGetCustomerAnalysis, useAnalyzeCustomer, useCreateCustomer, useUpdateCustomer, useDeleteCustomer, getGetCustomerAnalysisQueryKey, getListCustomersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { AlertCircle, User, Activity, Trash2, Plus, Edit } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

export default function AnalysisPage() {
  const { data: customers, isLoading: isCustomersLoading } = useListCustomers();
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
      <div className="md:col-span-4 lg:col-span-3 flex flex-col gap-4 border-r pr-6 h-full">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-serif text-primary">고객 목록</h2>
          <CustomerDialog />
        </div>
        <ScrollArea className="flex-1 -mx-4 px-4">
          {isCustomersLoading ? (
            <div className="space-y-2">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {customers?.map(c => (
                <div 
                  key={c.id} 
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedCustomerId === c.id ? 'bg-primary/5 border-primary' : 'hover:bg-muted'}`}
                  onClick={() => setSelectedCustomerId(c.id)}
                >
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.skinType} • {c.ageGroup}</div>
                </div>
              ))}
              {customers?.length === 0 && <div className="text-center text-muted-foreground p-4">고객이 없습니다.</div>}
            </div>
          )}
        </ScrollArea>
      </div>
      
      <div className="md:col-span-8 lg:col-span-9 h-full overflow-auto">
        {selectedCustomerId ? (
          <CustomerDetail id={selectedCustomerId} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground flex-col gap-2">
            <User className="h-12 w-12 opacity-20" />
            <p>고객을 선택하여 분석 정보를 확인하세요.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomerDetail({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: customers } = useListCustomers();
  const customer = customers?.find(c => c.id === id);
  
  const { data: analysis, isLoading: isAnalysisLoading } = useGetCustomerAnalysis(id, { 
    query: { enabled: !!id, queryKey: getGetCustomerAnalysisQueryKey(id) } 
  });
  
  const analyzeMutation = useAnalyzeCustomer();
  const deleteMutation = useDeleteCustomer();
  
  if (!customer) return null;

  const handleAnalyze = () => {
    analyzeMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCustomerAnalysisQueryKey(id) });
        toast({ title: "분석 완료", description: "고객 데이터 분석이 완료되었습니다." });
      },
      onError: () => toast({ title: "분석 실패", description: "분석 중 오류가 발생했습니다.", variant: "destructive" })
    });
  };

  const handleDelete = () => {
    if (confirm("정말 이 고객을 삭제하시겠습니까?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
          toast({ title: "삭제 완료" });
        }
      });
    }
  };

  const chartData = analysis ? [
    { subject: '보습', A: analysis.moistureScore || 0, fullMark: 100 },
    { subject: '진정', A: analysis.soothingScore || 0, fullMark: 100 },
    { subject: '탄력', A: analysis.elasticityScore || 0, fullMark: 100 },
    { subject: '장벽', A: analysis.barrierScore || 0, fullMark: 100 },
    { subject: '미백', A: analysis.brighteningScore || 0, fullMark: 100 },
    { subject: '트러블', A: analysis.troubleScore || 0, fullMark: 100 },
  ] : [];

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-serif font-bold text-primary">{customer.name}</h2>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Badge variant="outline">{customer.gender}</Badge>
            <Badge variant="outline">{customer.ageGroup}</Badge>
            <Badge variant="secondary">{customer.skinType}</Badge>
            {customer.skinConcerns?.map(sc => <Badge key={sc} className="bg-primary/10 text-primary hover:bg-primary/20">{sc}</Badge>)}
          </div>
        </div>
        <div className="flex gap-2">
          <CustomerDialog customer={customer} />
          <Button variant="destructive" size="icon" onClick={handleDelete} disabled={deleteMutation.isPending}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button onClick={handleAnalyze} disabled={analyzeMutation.isPending} className="bg-primary text-primary-foreground">
            {analyzeMutation.isPending ? <Activity className="mr-2 h-4 w-4 animate-spin" /> : <Activity className="mr-2 h-4 w-4" />}
            분석 실행
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif">라이프스타일 데이터</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-y-4 text-sm">
              <div><span className="text-muted-foreground block mb-1">민감도</span>{customer.sensitivity || '-'}</div>
              <div><span className="text-muted-foreground block mb-1">수면 시간</span>{customer.sleepHours ? `${customer.sleepHours}시간` : '-'}</div>
              <div><span className="text-muted-foreground block mb-1">스트레스</span>{customer.stressLevel || '-'}</div>
              <div><span className="text-muted-foreground block mb-1">수분 섭취</span>{customer.waterIntake || '-'}</div>
              <div><span className="text-muted-foreground block mb-1">야외 활동</span>{customer.outdoorActivity || '-'}</div>
              <div><span className="text-muted-foreground block mb-1">환경 요인</span>{customer.environmentFactors?.join(', ') || '-'}</div>
            </div>
          </CardContent>
        </Card>

        {isAnalysisLoading ? (
          <Skeleton className="h-[300px] w-full" />
        ) : analysis ? (
          <Card className="border-none shadow-sm bg-gradient-to-br from-card to-primary/5">
            <CardHeader>
              <CardTitle className="font-serif flex justify-between">
                <span>분석 결과</span>
                <span className="text-2xl text-primary">{analysis.overallScore}점</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analysis.sensitivityWarning && (
                <div className="bg-destructive/10 text-destructive p-3 rounded-md flex items-center gap-2 mb-4 text-sm font-medium">
                  <AlertCircle className="h-4 w-4" />
                  주의: 높은 민감도 감지됨. 자극적인 성분 배제 필수.
                </div>
              )}
              
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                    <PolarGrid stroke="var(--color-border)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: "var(--color-foreground)", fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{fontSize: 10}} />
                    <Radar name="피부 상태" dataKey="A" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.4} />
                    <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="mt-4 p-4 bg-background rounded-lg text-sm leading-relaxed border">
                {analysis.lifestyleComment}
              </div>
              
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">추천 제형</span>
                <Badge variant="secondary" className="px-3 py-1">{analysis.recommendedProductType}</Badge>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-none shadow-sm flex flex-col items-center justify-center h-[300px] text-muted-foreground">
            <p>아직 분석 결과가 없습니다.</p>
            <Button variant="outline" className="mt-4" onClick={handleAnalyze}>분석 실행하기</Button>
          </Card>
        )}
      </div>
    </div>
  );
}

function CustomerDialog({ customer }: { customer?: any }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  
  const isEdit = !!customer;
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: any = {
      name: formData.get("name"),
      gender: formData.get("gender"),
      ageGroup: formData.get("ageGroup"),
      skinType: formData.get("skinType"),
      sensitivity: formData.get("sensitivity"),
      sleepHours: numOrUndefined(formData.get("sleepHours")),
      stressLevel: formData.get("stressLevel"),
      waterIntake: formData.get("waterIntake"),
      outdoorActivity: formData.get("outdoorActivity"),
      preferredProductType: formData.get("preferredProductType"),
      memo: formData.get("memo"),
      skinConcerns: Array.from(formData.getAll("skinConcerns")),
      environmentFactors: Array.from(formData.getAll("environmentFactors")),
    };

    if (isEdit) {
      updateMutation.mutate({ id: customer.id, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
          setOpen(false);
          toast({ title: "수정 완료" });
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
          setOpen(false);
          toast({ title: "생성 완료" });
        }
      });
    }
  };

  const skinConcernOptions = ['보습', '진정', '탄력', '주름', '미백', '모공', '트러블', '피부 장벽'];
  const envOptions = ['자외선', '미세먼지', '건조', '냉난방'];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="outline" size="icon"><Edit className="h-4 w-4" /></Button>
        ) : (
          <Button><Plus className="h-4 w-4 mr-2" /> 신규 고객</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{isEdit ? '고객 정보 수정' : '신규 고객 등록'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>이름</Label>
              <Input name="name" defaultValue={customer?.name} required />
            </div>
            <div className="space-y-2">
              <Label>성별</Label>
              <Select name="gender" defaultValue={customer?.gender}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="남성">남성</SelectItem>
                  <SelectItem value="여성">여성</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>연령대</Label>
              <Select name="ageGroup" defaultValue={customer?.ageGroup}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="10대">10대</SelectItem>
                  <SelectItem value="20대">20대</SelectItem>
                  <SelectItem value="30대">30대</SelectItem>
                  <SelectItem value="40대">40대</SelectItem>
                  <SelectItem value="50대 이상">50대 이상</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>피부 타입</Label>
              <Select name="skinType" defaultValue={customer?.skinType}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="건성">건성</SelectItem>
                  <SelectItem value="지성">지성</SelectItem>
                  <SelectItem value="복합성">복합성</SelectItem>
                  <SelectItem value="민감성">민감성</SelectItem>
                  <SelectItem value="중성">중성</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>피부 고민 (다중 선택)</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {skinConcernOptions.map(opt => (
                  <div key={opt} className="flex items-center space-x-2">
                    <Checkbox id={`sc-${opt}`} name="skinConcerns" value={opt} defaultChecked={customer?.skinConcerns?.includes(opt)} />
                    <label htmlFor={`sc-${opt}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{opt}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>환경 요인 (다중 선택)</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {envOptions.map(opt => (
                  <div key={opt} className="flex items-center space-x-2">
                    <Checkbox id={`env-${opt}`} name="environmentFactors" value={opt} defaultChecked={customer?.environmentFactors?.includes(opt)} />
                    <label htmlFor={`env-${opt}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{opt}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>민감도</Label>
              <Select name="sensitivity" defaultValue={customer?.sensitivity}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="낮음">낮음</SelectItem>
                  <SelectItem value="보통">보통</SelectItem>
                  <SelectItem value="높음">높음</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>수면 시간 (시간)</Label>
              <Input type="number" name="sleepHours" defaultValue={customer?.sleepHours} />
            </div>

            <div className="space-y-2">
              <Label>스트레스</Label>
              <Select name="stressLevel" defaultValue={customer?.stressLevel}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="낮음">낮음</SelectItem>
                  <SelectItem value="보통">보통</SelectItem>
                  <SelectItem value="높음">높음</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>선호 제형</Label>
              <Select name="preferredProductType" defaultValue={customer?.preferredProductType}>
                <SelectTrigger><SelectValue placeholder="선택" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="앰플">앰플</SelectItem>
                  <SelectItem value="세럼">세럼</SelectItem>
                  <SelectItem value="크림">크림</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>메모</Label>
              <Textarea name="memo" defaultValue={customer?.memo || ''} />
            </div>
          </div>
          
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button type="submit" className="bg-primary text-primary-foreground">{isEdit ? '수정' : '생성'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
