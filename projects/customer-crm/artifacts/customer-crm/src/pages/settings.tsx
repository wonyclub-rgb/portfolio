import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, useResetData, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function SettingsPage() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const resetData = useResetData();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings) {
      const initial: Record<string, string> = {};
      settings.forEach(s => {
        initial[s.key] = s.value;
      });
      setFormData(initial);
    }
  }, [settings]);

  const handleSave = () => {
    const newSettings = Object.entries(formData).map(([key, value]) => ({ key, value }));
    updateSettings.mutate({ data: { settings: newSettings } }, {
      onSuccess: () => {
        toast({ title: "설정 저장됨" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: () => toast({ title: "설정 저장 실패", variant: "destructive" })
    });
  };

  const handleReset = () => {
    resetData.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "데이터 초기화 완료" });
        window.location.reload();
      }
    });
  };

  if (isLoading || !settings) {
    return (
      <div className="flex-1 p-8 pt-6">
        <Skeleton className="h-8 w-32 mb-6" />
        <Card className="max-w-2xl"><CardContent className="h-64 mt-6" /></Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">설정</h2>
      </div>

      <div className="grid gap-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>기본 설정</CardTitle>
            <CardDescription>회사 정보 및 기본 값을 설정합니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>회사명</Label>
              <Input 
                value={formData['companyName'] || ''} 
                onChange={(e) => setFormData({...formData, companyName: e.target.value})} 
              />
            </div>
            <div className="space-y-2">
              <Label>고객 코드 접두사</Label>
              <Input 
                value={formData['customerCodePrefix'] || ''} 
                onChange={(e) => setFormData({...formData, customerCodePrefix: e.target.value})} 
              />
            </div>
            <div className="space-y-2">
              <Label>기본 담당자</Label>
              <Input 
                value={formData['defaultManager'] || ''} 
                onChange={(e) => setFormData({...formData, defaultManager: e.target.value})} 
              />
            </div>
            <Button onClick={handleSave} disabled={updateSettings.isPending}>
              {updateSettings.isPending ? "저장 중..." : "저장하기"}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">위험 구역</CardTitle>
            <CardDescription>데이터를 모두 삭제합니다. 이 작업은 되돌릴 수 없습니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">데이터 초기화</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>정말 모든 데이터를 삭제하시겠습니까?</AlertDialogTitle>
                  <AlertDialogDescription>
                    모든 고객 데이터, 상담 이력, 태그, 설정이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>취소</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset} className="bg-destructive hover:bg-destructive/90">
                    삭제 확인
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}