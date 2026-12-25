import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetNrankSettings, useUpdateNrankSettings, useResetNrankData } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, Building2, Target, Key, AlertTriangle, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CYCLES = ["매일", "주 3회", "주 1회", "월 1회"];

const settingsSchema = z.object({
  companyName: z.string().min(1, "회사명을 입력해주세요"),
  defaultTargetRank: z.coerce.number().int().min(1, "1 이상의 숫자를 입력해주세요"),
  trackingCycle: z.string().min(1),
  rankOutThreshold: z.coerce.number().int().min(1, "1 이상의 숫자를 입력해주세요"),
  autoTracking: z.boolean(),
  apiKey: z.string().optional(),
});

type SettingsForm = z.input<typeof settingsSchema>;

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetNrankSettings();
  const updateSettings = useUpdateNrankSettings();
  const resetData = useResetNrankData();

  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      companyName: "",
      defaultTargetRank: 10,
      trackingCycle: "매일",
      rankOutThreshold: 100,
      autoTracking: true,
      apiKey: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        companyName: settings.companyName,
        defaultTargetRank: settings.defaultTargetRank,
        trackingCycle: settings.trackingCycle,
        rankOutThreshold: settings.rankOutThreshold,
        autoTracking: settings.autoTracking,
        apiKey: "",
      });
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsForm) => {
    const payload = {
      companyName: data.companyName,
      defaultTargetRank: Number(data.defaultTargetRank),
      trackingCycle: data.trackingCycle,
      rankOutThreshold: Number(data.rankOutThreshold),
      autoTracking: data.autoTracking,
      ...(data.apiKey ? { apiKey: data.apiKey } : {}),
    };
    updateSettings.mutate({ data: payload }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/nrank/settings"] });
        toast({ title: "설정이 저장되었습니다." });
        form.setValue("apiKey", "");
      },
    });
  };

  const handleReset = () => {
    if (confirm("모든 키워드, 상품, 추적 기록이 삭제되고 샘플 데이터로 초기화됩니다. 계속하시겠습니까?")) {
      resetData.mutate(undefined, {
        onSuccess: () => {
          queryClient.invalidateQueries();
          toast({ title: "데이터가 초기화되었습니다." });
        },
      });
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">설정</h1>
        <p className="text-slate-500 mt-1">추적 기본값과 시스템 환경을 관리합니다.</p>
      </div>

      <Card className="shadow-sm border-slate-200">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>일반 설정</CardTitle>
              <CardDescription>회사 정보와 순위 추적 기본 동작을 설정합니다.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-4">
                <h3 className="text-base font-semibold flex items-center gap-2 text-slate-800"><Building2 className="w-5 h-5 text-primary" /> 회사 정보</h3>
                <FormField control={form.control} name="companyName" render={({ field }) => (
                  <FormItem><FormLabel>회사명</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              <div className="space-y-4">
                <h3 className="text-base font-semibold flex items-center gap-2 text-slate-800"><Target className="w-5 h-5 text-primary" /> 추적 기본값</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField control={form.control} name="defaultTargetRank" render={({ field }) => (
                    <FormItem><FormLabel>기본 목표 순위</FormLabel><FormControl><Input type="number" min={1} {...field} /></FormControl><FormDescription>신규 키워드 등록시 적용</FormDescription><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="rankOutThreshold" render={({ field }) => (
                    <FormItem><FormLabel>순위권외 기준</FormLabel><FormControl><Input type="number" min={1} {...field} /></FormControl><FormDescription>이 순위를 넘으면 순위권외 처리</FormDescription><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="trackingCycle" render={({ field }) => (
                    <FormItem>
                      <FormLabel>기본 추적 주기</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>{CYCLES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="autoTracking" render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-slate-100 p-4 bg-slate-50/50">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">자동 추적 활성화</FormLabel>
                      <FormDescription>설정된 주기에 따라 순위를 자동으로 수집합니다.</FormDescription>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )} />
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-base font-semibold flex items-center gap-2 text-slate-800"><Key className="w-5 h-5 text-primary" /> 수집 API 연동 (선택)</h3>
                <FormField control={form.control} name="apiKey" render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl><Input type="password" placeholder={settings?.hasApiKey ? "•••••••••••• (등록됨, 변경시에만 입력)" : "실제 순위 수집 연동시 입력"} {...field} /></FormControl>
                    <FormDescription>실제 네이버 쇼핑 수집 모듈 연동에 사용할 API 키입니다. 미입력시 내장 수집 엔진으로 동작합니다.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
            <CardFooter className="bg-slate-50/80 border-t border-slate-100 justify-end py-4">
              <Button type="submit" disabled={updateSettings.isPending} className="px-8 shadow-sm">
                {updateSettings.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                설정 저장
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <Card className="shadow-sm border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700"><AlertTriangle className="w-5 h-5" /> 데이터 초기화</CardTitle>
          <CardDescription>모든 데이터를 삭제하고 샘플 데이터로 되돌립니다. 이 작업은 되돌릴 수 없습니다.</CardDescription>
        </CardHeader>
        <CardFooter className="justify-end py-4">
          <Button variant="destructive" onClick={handleReset} disabled={resetData.isPending}>
            {resetData.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RotateCcw className="w-4 h-4 mr-2" />}
            샘플 데이터로 초기화
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
