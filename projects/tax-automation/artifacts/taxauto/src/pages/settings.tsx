import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetSettings, useUpdateSettings, useListRules, useCreateRule, useDeleteRule } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Slider } from "@/components/ui/slider";
import { Loader2, Save, Plus, Trash2, Key, Building2, BrainCircuit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const settingsSchema = z.object({
  companyName: z.string().min(1, "회사명을 입력해주세요"),
  defaultCreditAccount: z.string().min(1, "대변 계정 기본값을 입력해주세요"),
  vatIncluded: z.boolean(),
  confidenceThreshold: z.number().min(0).max(100),
  apiKey: z.string().optional(),
});

const ruleSchema = z.object({
  keyword: z.string().min(1, "키워드를 입력해주세요"),
  account: z.string().min(1, "추천 계정과목을 입력해주세요"),
  debitAccount: z.string().optional(),
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: settings, isLoading: isSettingsLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  
  const { data: rules, isLoading: isRulesLoading } = useListRules();
  const createRule = useCreateRule();
  const deleteRule = useDeleteRule();

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      companyName: "",
      defaultCreditAccount: "미지급금",
      vatIncluded: false,
      confidenceThreshold: 80,
      apiKey: "",
    }
  });

  const ruleForm = useForm<z.infer<typeof ruleSchema>>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      keyword: "",
      account: "",
      debitAccount: ""
    }
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        companyName: settings.companyName,
        defaultCreditAccount: settings.defaultCreditAccount,
        vatIncluded: settings.vatIncluded,
        confidenceThreshold: settings.confidenceThreshold,
        apiKey: "", // Don't populate existing key
      });
    }
  }, [settings, form]);

  const onSettingsSubmit = (data: z.infer<typeof settingsSchema>) => {
    updateSettings.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "설정이 저장되었습니다." });
        queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      }
    });
  };

  const onRuleSubmit = (data: z.infer<typeof ruleSchema>) => {
    createRule.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "규칙이 추가되었습니다." });
        queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
        ruleForm.reset();
      }
    });
  };

  const handleDeleteRule = (id: number) => {
    deleteRule.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "규칙이 삭제되었습니다." });
        queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      }
    });
  };

  if (isSettingsLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">환경설정</h1>
        <p className="text-slate-500 mt-1">시스템 기본값과 AI 분개 규칙을 관리합니다.</p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="general">일반 설정</TabsTrigger>
          <TabsTrigger value="rules">분개 규칙 관리</TabsTrigger>
        </TabsList>
        
        <TabsContent value="general" className="mt-6">
          <Card className="shadow-sm border-slate-200">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSettingsSubmit)}>
                <CardHeader>
                  <CardTitle>일반 설정</CardTitle>
                  <CardDescription>회사 정보 및 회계 처리 기본값을 설정합니다.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                      <Building2 className="w-5 h-5 text-primary" /> 회사 정보
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="companyName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>회사명</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="defaultCreditAccount" render={({ field }) => (
                        <FormItem>
                          <FormLabel>대변 계정 기본값</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormDescription>카드 결제 시 적용될 기본 대변 계정입니다.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                      <BrainCircuit className="w-5 h-5 text-primary" /> AI 처리 설정
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="vatIncluded" render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-slate-100 p-4 bg-slate-50/50">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">부가세 포함 여부 기본값</FormLabel>
                            <FormDescription>업로드 데이터에 부가세가 분리되어 있지 않을 경우 적용</FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )} />
                      
                      <FormField control={form.control} name="confidenceThreshold" render={({ field }) => (
                        <FormItem className="rounded-lg border border-slate-100 p-4 bg-slate-50/50">
                          <div className="flex justify-between items-center mb-4">
                            <FormLabel className="text-base">AI 자동확정 신뢰도 기준</FormLabel>
                            <span className="font-mono font-bold text-primary">{field.value}%</span>
                          </div>
                          <FormControl>
                            <Slider 
                              min={50} max={99} step={1} 
                              value={[field.value]} 
                              onValueChange={(vals) => field.onChange(vals[0])} 
                              className="w-full"
                            />
                          </FormControl>
                          <FormDescription className="mt-2">이 기준을 넘는 분개는 '검토필요' 없이 바로 확정대기 상태가 됩니다.</FormDescription>
                        </FormItem>
                      )} />
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                      <Key className="w-5 h-5 text-primary" /> API 연동 (선택)
                    </h3>
                    <FormField control={form.control} name="apiKey" render={({ field }) => (
                      <FormItem>
                        <FormLabel>OpenAI API Key</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder={settings?.hasApiKey ? "•••••••••••••••• (이미 등록됨, 변경시에만 입력)" : "sk-..."} 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>외부 AI 엔진 연동이 필요한 경우에만 입력하세요.</FormDescription>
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
        </TabsContent>
        
        <TabsContent value="rules" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-1 shadow-sm border-slate-200 h-fit">
              <CardHeader>
                <CardTitle>새 규칙 추가</CardTitle>
                <CardDescription>특정 키워드 포함시 지정된 계정과목으로 강제 분류합니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...ruleForm}>
                  <form onSubmit={ruleForm.handleSubmit(onRuleSubmit)} className="space-y-4">
                    <FormField control={ruleForm.control} name="keyword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>키워드 (가맹점명)</FormLabel>
                        <FormControl><Input placeholder="예: 스타벅스, 카페" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={ruleForm.control} name="account" render={({ field }) => (
                      <FormItem>
                        <FormLabel>추천 계정과목 (차변)</FormLabel>
                        <FormControl><Input placeholder="예: 복리후생비" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={ruleForm.control} name="debitAccount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>대변 계정 (선택)</FormLabel>
                        <FormControl><Input placeholder="예: 미지급금" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full mt-2" disabled={createRule.isPending}>
                      <Plus className="w-4 h-4 mr-2" /> 추가하기
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle>등록된 규칙 목록</CardTitle>
                <CardDescription>가장 먼저 등록된 규칙이 우선 적용됩니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>가맹점 키워드</TableHead>
                      <TableHead>추천 계정과목 (차변)</TableHead>
                      <TableHead>대변 계정</TableHead>
                      <TableHead className="text-right w-[80px]">삭제</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isRulesLoading ? (
                      <TableRow><TableCell colSpan={4} className="text-center py-8">불러오는 중...</TableCell></TableRow>
                    ) : !rules || rules.length === 0 ? (
                      <TableRow><TableCell colSpan={4} className="text-center py-8 text-slate-500">등록된 규칙이 없습니다.</TableCell></TableRow>
                    ) : (
                      rules.map((rule) => (
                        <TableRow key={rule.id}>
                          <TableCell className="font-semibold text-slate-900">{rule.keyword}</TableCell>
                          <TableCell className="font-medium text-primary">{rule.account}</TableCell>
                          <TableCell className="text-slate-600">{rule.debitAccount || '-'}</TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-slate-400 hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteRule(rule.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
