import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useGetCustomer, useCreateCustomer, useUpdateCustomer, useDeleteCustomer, useListTags, useAssignTag, useUnassignTag, useCreateConsultation } from "@workspace/api-client-react";
import { getGetCustomerQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, X, Trash2, CalendarDays } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CustomerDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const isNew = !params.id || params.id === "new";
  const id = isNew ? 0 : Number(params.id);
  
  const { data, isLoading } = useGetCustomer(id, { 
    query: { enabled: !isNew, queryKey: getGetCustomerQueryKey(id) } 
  });
  const { data: allTags } = useListTags();

  const [formData, setFormData] = useState({
    name: "", phone: "", email: "", region: "", source: "", interestProduct: "", 
    inquiryContent: "", manager: "", memo: "",
    customerGrade: "C등급", consultationStatus: "상담대기", salesStage: "신규문의"
  });

  const [consultationData, setConsultationData] = useState({
    consultationDate: new Date().toISOString().split('T')[0],
    consultant: "",
    consultationType: "전화",
    content: "",
    result: ""
  });

  useEffect(() => {
    if (data?.customer) {
      setFormData({
        name: data.customer.name,
        phone: data.customer.phone,
        email: data.customer.email || "",
        region: data.customer.region || "",
        source: data.customer.source || "",
        interestProduct: data.customer.interestProduct || "",
        inquiryContent: data.customer.inquiryContent || "",
        manager: data.customer.manager || "",
        memo: data.customer.memo || "",
        customerGrade: data.customer.customerGrade,
        consultationStatus: data.customer.consultationStatus,
        salesStage: data.customer.salesStage,
      });
    }
  }, [data]);

  const createCustomer = useCreateCustomer({
    mutation: {
      onSuccess: (newCust) => {
        toast({ title: "고객 등록 완료" });
        setLocation(`/customers/${newCust.id}`);
      }
    }
  });

  const updateCustomer = useUpdateCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: "고객 정보 수정 완료" });
        queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) });
      }
    }
  });

  const deleteCustomer = useDeleteCustomer({
    mutation: {
      onSuccess: () => {
        toast({ title: "고객 삭제 완료" });
        setLocation("/customers");
      }
    }
  });

  const assignTag = useAssignTag({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) }) }
  });

  const unassignTag = useUnassignTag({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) }) }
  });

  const createConsultation = useCreateConsultation({
    mutation: {
      onSuccess: () => {
        toast({ title: "상담 이력 등록 완료" });
        setConsultationData({ ...consultationData, content: "", result: "" });
        queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) });
      }
    }
  });

  const handleSaveCustomer = () => {
    if (!formData.name || !formData.phone) {
      toast({ title: "이름과 연락처는 필수입니다.", variant: "destructive" });
      return;
    }

    if (isNew) {
      createCustomer.mutate({ data: formData });
    } else {
      updateCustomer.mutate({ id, data: formData });
    }
  };

  const handleSaveConsultation = () => {
    if (!consultationData.content || !consultationData.consultant) {
      toast({ title: "상담자와 상담내용은 필수입니다.", variant: "destructive" });
      return;
    }
    createConsultation.mutate({ data: { customerId: id, ...consultationData } });
  };

  const unassignedTags = allTags?.filter(t => !data?.tags?.find(dt => dt.id === t.id)) || [];

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 max-w-5xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/customers")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-3xl font-bold tracking-tight">
            {isNew ? "신규 고객 등록" : "고객 상세 정보"}
          </h2>
        </div>
        {!isNew && (
          <Button variant="destructive" size="sm" onClick={() => {
            if(confirm('정말 이 고객을 삭제하시겠습니까?')) deleteCustomer.mutate({ id });
          }}>
            <Trash2 className="w-4 h-4 mr-2" /> 삭제
          </Button>
        )}
      </div>

      {!isNew && isLoading ? (
        <Card><CardContent className="p-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-4 border-b mb-4">
                <div className="flex justify-between items-center">
                  <CardTitle>기본 정보</CardTitle>
                  <Button size="sm" onClick={handleSaveCustomer} disabled={createCustomer.isPending || updateCustomer.isPending}>
                    저장
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>이름 <span className="text-destructive">*</span></Label>
                    <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>연락처 <span className="text-destructive">*</span></Label>
                    <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>이메일</Label>
                    <Input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>지역</Label>
                    <Input value={formData.region} onChange={e => setFormData({...formData, region: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>관심상품</Label>
                    <Input value={formData.interestProduct} onChange={e => setFormData({...formData, interestProduct: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>담당자</Label>
                    <Input value={formData.manager} onChange={e => setFormData({...formData, manager: e.target.value})} />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>문의내용</Label>
                    <Textarea value={formData.inquiryContent} onChange={e => setFormData({...formData, inquiryContent: e.target.value})} />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>메모 (내부용)</Label>
                    <Textarea value={formData.memo} onChange={e => setFormData({...formData, memo: e.target.value})} className="bg-slate-50 dark:bg-slate-900" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {!isNew && (
              <Card>
                <CardHeader className="border-b pb-4 mb-4">
                  <CardTitle>상담 이력</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* New Consultation Form */}
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg space-y-4 border">
                    <h4 className="font-semibold text-sm">신규 상담 등록</h4>
                    <div className="grid grid-cols-3 gap-4">
                       <div className="space-y-2">
                         <Label>상담일시</Label>
                         <Input type="date" value={consultationData.consultationDate} onChange={e => setConsultationData({...consultationData, consultationDate: e.target.value})} />
                       </div>
                       <div className="space-y-2">
                         <Label>상담자 <span className="text-destructive">*</span></Label>
                         <Input value={consultationData.consultant} onChange={e => setConsultationData({...consultationData, consultant: e.target.value})} placeholder="담당자명" />
                       </div>
                       <div className="space-y-2">
                         <Label>상담유형</Label>
                         <Select value={consultationData.consultationType} onValueChange={v => setConsultationData({...consultationData, consultationType: v})}>
                           <SelectTrigger><SelectValue /></SelectTrigger>
                           <SelectContent>
                             <SelectItem value="전화">전화</SelectItem>
                             <SelectItem value="문자">문자</SelectItem>
                             <SelectItem value="카카오톡">카카오톡</SelectItem>
                             <SelectItem value="방문">방문</SelectItem>
                           </SelectContent>
                         </Select>
                       </div>
                    </div>
                    <div className="space-y-2">
                       <Label>상담내용 <span className="text-destructive">*</span></Label>
                       <Textarea value={consultationData.content} onChange={e => setConsultationData({...consultationData, content: e.target.value})} />
                    </div>
                    <Button size="sm" onClick={handleSaveConsultation} disabled={createConsultation.isPending}>상담 이력 추가</Button>
                  </div>

                  {/* History Timeline */}
                  <div className="space-y-4">
                    {data?.consultations?.map(c => (
                      <div key={c.id} className="flex gap-4 p-4 border rounded-lg">
                        <div className="mt-1"><CalendarDays className="h-5 w-5 text-slate-400" /></div>
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between">
                            <span className="font-semibold text-sm">{c.consultant} <span className="text-slate-500 font-normal ml-2">({c.consultationType})</span></span>
                            <span className="text-xs text-slate-500">{new Date(c.consultationDate).toLocaleString()}</span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{c.content}</p>
                          {c.result && <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2 rounded">결과: {c.result}</p>}
                        </div>
                      </div>
                    ))}
                    {(!data?.consultations || data.consultations.length === 0) && (
                      <div className="text-center py-8 text-slate-500">등록된 상담 이력이 없습니다.</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-4"><CardTitle>상태 정보</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                 <div className="space-y-2">
                   <Label>고객 등급</Label>
                   <Select value={formData.customerGrade} onValueChange={v => setFormData({...formData, customerGrade: v})}>
                     <SelectTrigger><SelectValue /></SelectTrigger>
                     <SelectContent>
                       <SelectItem value="A등급">A등급 (계약확실)</SelectItem>
                       <SelectItem value="B등급">B등급 (관심고객)</SelectItem>
                       <SelectItem value="C등급">C등급 (일반문의)</SelectItem>
                       <SelectItem value="D등급">D등급 (단순문의)</SelectItem>
                       <SelectItem value="보류">보류</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
                 <div className="space-y-2">
                   <Label>상담 상태</Label>
                   <Select value={formData.consultationStatus} onValueChange={v => setFormData({...formData, consultationStatus: v})}>
                     <SelectTrigger><SelectValue /></SelectTrigger>
                     <SelectContent>
                       <SelectItem value="상담대기">상담대기</SelectItem>
                       <SelectItem value="상담진행">상담진행</SelectItem>
                       <SelectItem value="재상담예정">재상담예정</SelectItem>
                       <SelectItem value="견적전달">견적전달</SelectItem>
                       <SelectItem value="계약검토">계약검토</SelectItem>
                       <SelectItem value="계약완료">계약완료</SelectItem>
                       <SelectItem value="보류">보류</SelectItem>
                       <SelectItem value="실패">실패</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
                 <div className="space-y-2">
                   <Label>영업 단계</Label>
                   <Select value={formData.salesStage} onValueChange={v => setFormData({...formData, salesStage: v})}>
                     <SelectTrigger><SelectValue /></SelectTrigger>
                     <SelectContent>
                       <SelectItem value="신규문의">신규문의</SelectItem>
                       <SelectItem value="상담대기">상담대기</SelectItem>
                       <SelectItem value="1차상담">1차상담</SelectItem>
                       <SelectItem value="견적전달">견적전달</SelectItem>
                       <SelectItem value="계약검토">계약검토</SelectItem>
                       <SelectItem value="계약완료">계약완료</SelectItem>
                       <SelectItem value="보류">보류</SelectItem>
                       <SelectItem value="실패">실패</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
              </CardContent>
            </Card>

            {!isNew && (
              <Card>
                <CardHeader className="pb-4"><CardTitle>태그</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {data?.tags?.map(t => (
                      <Badge key={t.id} style={{ backgroundColor: t.color, color: '#fff' }} className="flex items-center gap-1 pr-1 py-1">
                        {t.name}
                        <button onClick={() => unassignTag.mutate({ id, tagId: t.id })} className="hover:bg-black/20 rounded-full p-0.5">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                    {(!data?.tags || data.tags.length === 0) && <span className="text-sm text-muted-foreground">태그가 없습니다.</span>}
                  </div>
                  
                  {unassignedTags.length > 0 && (
                    <div className="pt-4 border-t">
                      <Label className="mb-2 block text-xs text-muted-foreground">태그 추가</Label>
                      <div className="flex flex-wrap gap-2">
                        {unassignedTags.map(t => (
                          <Badge 
                            key={t.id} 
                            variant="outline"
                            className="cursor-pointer hover:bg-slate-100"
                            onClick={() => assignTag.mutate({ id, data: { tagId: t.id } })}
                          >
                            <Plus className="h-3 w-3 mr-1" /> {t.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}