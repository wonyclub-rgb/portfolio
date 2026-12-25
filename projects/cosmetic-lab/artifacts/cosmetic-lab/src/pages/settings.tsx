import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Save, Plus, Trash2, Cpu, Settings2, SlidersHorizontal, ListChecks } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Slider } from "@/components/ui/slider";

export default function SettingsPage() {
  const { data: settings, isLoading } = useGetSettings();
  const updateMutation = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (settings) {
      setFormData({
        companyName: settings.companyName || "",
        logoText: settings.logoText || "",
        defaultProductType: settings.defaultProductType || "앰플",
        scoreThreshold: settings.scoreThreshold || 70,
        weightSleep: settings.weightSleep || 5,
        weightStress: settings.weightStress || 5,
        weightWater: settings.weightWater || 5,
        weightEnvironment: settings.weightEnvironment || 5,
        manufacturingSteps: settings.manufacturingSteps || [],
        qualityCheckItems: settings.qualityCheckItems || [],
      });
    }
  }, [settings]);

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">로딩 중...</div>;
  if (!settings) return null;

  const handleSave = () => {
    updateMutation.mutate({ data: formData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "설정 저장 완료", description: "시스템 설정이 업데이트되었습니다." });
      },
      onError: () => {
        toast({ title: "저장 실패", description: "설정 저장 중 오류가 발생했습니다.", variant: "destructive" });
      }
    });
  };

  const handleListChange = (listName: 'manufacturingSteps' | 'qualityCheckItems', index: number, value: string) => {
    const newList = [...formData[listName]];
    newList[index] = value;
    setFormData({ ...formData, [listName]: newList });
  };

  const addListItem = (listName: 'manufacturingSteps' | 'qualityCheckItems') => {
    setFormData({ ...formData, [listName]: [...formData[listName], ""] });
  };

  const removeListItem = (listName: 'manufacturingSteps' | 'qualityCheckItems', index: number) => {
    const newList = formData[listName].filter((_: any, i: number) => i !== index);
    setFormData({ ...formData, [listName]: newList });
  };

  return (
    <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif text-primary">시스템 설정</h2>
          <p className="text-muted-foreground mt-1 text-sm">AI 코스메틱 랩 환경 설정 및 추천 엔진 파라미터 조정</p>
        </div>
        <Button onClick={handleSave} disabled={updateMutation.isPending} className="bg-primary">
          <Save className="h-4 w-4 mr-2" /> 변경사항 저장
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* General Settings */}
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-serif flex items-center">
              <Settings2 className="h-5 w-5 mr-2 text-primary" /> 기본 정보
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>회사명</Label>
                <Input 
                  value={formData.companyName || ""} 
                  onChange={(e) => setFormData({...formData, companyName: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label>로고 텍스트</Label>
                <Input 
                  value={formData.logoText || ""} 
                  onChange={(e) => setFormData({...formData, logoText: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label>기본 추천 제형</Label>
                <Select 
                  value={formData.defaultProductType || ""} 
                  onValueChange={(val) => setFormData({...formData, defaultProductType: val})}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="앰플">앰플</SelectItem>
                    <SelectItem value="세럼">세럼</SelectItem>
                    <SelectItem value="크림">크림</SelectItem>
                    <SelectItem value="토너">토너</SelectItem>
                    <SelectItem value="로션">로션</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>AI 엔진 연동 상태</Label>
                <div className="h-10 flex items-center px-3 border rounded-md bg-muted/30">
                  {settings.aiApiKeyConfigured ? (
                    <Badge className="bg-primary/20 text-primary hover:bg-primary/20 border-none"><Cpu className="h-3 w-3 mr-1" /> AI 엔진 연동됨</Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground"><Cpu className="h-3 w-3 mr-1" /> 규칙 기반 엔진 사용 중</Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Engine Parameters */}
        <Card className="border-none shadow-sm">
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-serif flex items-center">
              <SlidersHorizontal className="h-5 w-5 mr-2 text-primary" /> 분석 엔진 파라미터 가중치 (0-10)
            </CardTitle>
            <CardDescription>라이프스타일 요인이 피부 점수 감점에 미치는 영향을 설정합니다.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-8">
            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>수면 부족 페널티 가중치</Label>
                <span className="font-bold text-primary">{formData.weightSleep}</span>
              </div>
              <Slider 
                max={10} step={1} 
                value={[formData.weightSleep || 5]} 
                onValueChange={(vals) => setFormData({...formData, weightSleep: vals[0]})} 
              />
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>스트레스 페널티 가중치</Label>
                <span className="font-bold text-primary">{formData.weightStress}</span>
              </div>
              <Slider 
                max={10} step={1} 
                value={[formData.weightStress || 5]} 
                onValueChange={(vals) => setFormData({...formData, weightStress: vals[0]})} 
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>수분 섭취 부족 페널티 가중치</Label>
                <span className="font-bold text-primary">{formData.weightWater}</span>
              </div>
              <Slider 
                max={10} step={1} 
                value={[formData.weightWater || 5]} 
                onValueChange={(vals) => setFormData({...formData, weightWater: vals[0]})} 
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>환경 요인(자외선/미세먼지) 페널티 가중치</Label>
                <span className="font-bold text-primary">{formData.weightEnvironment}</span>
              </div>
              <Slider 
                max={10} step={1} 
                value={[formData.weightEnvironment || 5]} 
                onValueChange={(vals) => setFormData({...formData, weightEnvironment: vals[0]})} 
              />
            </div>

            <div className="space-y-3 pt-4 border-t">
              <div className="flex justify-between items-center">
                <Label>주의 필요 기준 점수 (이 점수 미만일 경우 경고 표시)</Label>
                <div className="w-24">
                  <Input 
                    type="number" 
                    value={formData.scoreThreshold || 70} 
                    onChange={(e) => setFormData({...formData, scoreThreshold: Number(e.target.value)})} 
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Process Config */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="text-lg font-serif flex items-center justify-between">
                <div className="flex items-center"><ListChecks className="h-5 w-5 mr-2 text-primary" /> 제조 공정 단계</div>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => addListItem('manufacturingSteps')}>
                  <Plus className="h-3 w-3 mr-1" /> 추가
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-2">
                {formData.manufacturingSteps?.map((step: string, index: number) => (
                  <div key={index} className="flex gap-2 items-center">
                    <span className="text-sm font-medium text-muted-foreground w-6 text-center">{index + 1}.</span>
                    <Input 
                      value={step} 
                      onChange={(e) => handleListChange('manufacturingSteps', index, e.target.value)} 
                      className="h-8"
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeListItem('manufacturingSteps', index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="text-lg font-serif flex items-center justify-between">
                <div className="flex items-center"><ListChecks className="h-5 w-5 mr-2 text-primary" /> 품질 검사 항목</div>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => addListItem('qualityCheckItems')}>
                  <Plus className="h-3 w-3 mr-1" /> 추가
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-2">
                {formData.qualityCheckItems?.map((item: string, index: number) => (
                  <div key={index} className="flex gap-2 items-center">
                    <span className="text-sm font-medium text-muted-foreground w-6 text-center">{index + 1}.</span>
                    <Input 
                      value={item} 
                      onChange={(e) => handleListChange('qualityCheckItems', index, e.target.value)} 
                      className="h-8"
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeListItem('qualityCheckItems', index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
