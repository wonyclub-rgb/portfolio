import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    hospitalName: "",
    hospitalPhone: "",
    hospitalAddress: "",
    openingHours: "",
    kakaoApiKey: "",
    smsApiKey: "",
    pushEnabled: true
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        hospitalName: settings.hospitalName || "",
        hospitalPhone: settings.hospitalPhone || "",
        hospitalAddress: settings.hospitalAddress || "",
        openingHours: settings.openingHours || "",
        kakaoApiKey: settings.kakaoApiKey || "",
        smsApiKey: settings.smsApiKey || "",
        pushEnabled: settings.pushEnabled ?? true
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings.mutate({ data: formData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "설정이 저장되었습니다." });
      }
    });
  };

  if (isLoading) return <div className="p-8">로딩 중...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">설정</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>병원 기본 정보</CardTitle>
            <CardDescription>환자에게 노출되는 병원의 기본 정보입니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>병원명</Label>
                <Input value={formData.hospitalName} onChange={e => setFormData({...formData, hospitalName: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label>대표 전화번호</Label>
                <Input value={formData.hospitalPhone} onChange={e => setFormData({...formData, hospitalPhone: e.target.value})} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>주소</Label>
              <Input value={formData.hospitalAddress} onChange={e => setFormData({...formData, hospitalAddress: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>운영시간</Label>
              <Input value={formData.openingHours} onChange={e => setFormData({...formData, openingHours: e.target.value})} placeholder="평일 09:00 - 18:00" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>연동 설정</CardTitle>
            <CardDescription>메시지 발송을 위한 API 연동 설정입니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>카카오 알림톡 API 키</Label>
              <Input value={formData.kakaoApiKey} onChange={e => setFormData({...formData, kakaoApiKey: e.target.value})} placeholder="키가 설정되어 있습니다" />
            </div>
            <div className="space-y-2">
              <Label>SMS API 키</Label>
              <Input value={formData.smsApiKey} onChange={e => setFormData({...formData, smsApiKey: e.target.value})} placeholder="키가 설정되어 있습니다" />
            </div>
            <div className="flex items-center justify-between pt-4 border-t mt-4">
              <div>
                <Label className="text-base">앱 푸시 알림 사용</Label>
                <p className="text-sm text-muted-foreground">환자 모바일 앱으로 푸시 알림을 발송합니다.</p>
              </div>
              <Switch 
                checked={formData.pushEnabled} 
                onCheckedChange={checked => setFormData({...formData, pushEnabled: checked})} 
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={updateSettings.isPending}>설정 저장</Button>
        </div>
      </form>
    </div>
  );
}
