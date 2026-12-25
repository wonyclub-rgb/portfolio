import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  useSubmitPublicInquiry,
  useListPublicOrganizations,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2 } from "lucide-react";

export default function Register() {
  const { toast } = useToast();
  const [success, setSuccess] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const { data: organizations } = useListPublicOrganizations();

  const form = useForm({
    defaultValues: {
      organizationSlug: "",
      name: "",
      phone: "",
      email: "",
      region: "",
      interestProduct: "",
      inquiryContent: "",
      privacyConsent: false,
      marketingConsent: false
    }
  });

  const submitInquiry = useSubmitPublicInquiry({
    mutation: {
      onSuccess: (data) => {
        setSuccess(true);
        setIsDuplicate(data.duplicate);
      },
      onError: () => {
        toast({
          title: "등록 실패",
          description: "일시적인 오류가 발생했습니다. 다시 시도해주세요.",
          variant: "destructive"
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    if (!data.organizationSlug) {
      toast({
        title: "회사 선택 필요",
        description: "상담을 신청할 회사를 선택해주세요.",
        variant: "destructive"
      });
      return;
    }
    if (!data.privacyConsent) {
      toast({
        title: "동의 필요",
        description: "개인정보 수집 및 이용에 동의해야 합니다.",
        variant: "destructive"
      });
      return;
    }
    submitInquiry.mutate({ data });
  };

  if (success) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Card className="w-full max-w-md shadow-xl border-slate-200 dark:border-slate-800 text-center py-8">
          <CardContent className="space-y-6 pt-6">
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">등록이 완료되었습니다</h2>
              <p className="text-slate-500">
                {isDuplicate ? "기존 정보에 문의 내용이 추가되었습니다." : "빠른 시일 내에 연락드리겠습니다."}
              </p>
            </div>
            <Button className="w-full" onClick={() => {
              setSuccess(false);
              form.reset();
            }}>
              새로운 상담 등록
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 py-12">
      <Card className="w-full max-w-xl shadow-xl border-slate-200 dark:border-slate-800">
        <CardHeader className="space-y-2 text-center pb-8 border-b">
          <CardTitle className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">고객 자동 등록</CardTitle>
          <CardDescription className="text-base text-slate-500">
            아래 정보를 입력해주시면 담당자가 빠르게 연락드리겠습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="organizationSlug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>상담 신청 회사 <span className="text-destructive">*</span></FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="회사를 선택해주세요" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {organizations?.map((org) => (
                          <SelectItem key={org.slug} value={org.slug}>
                            {org.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>이름 <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder="홍길동" required {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>연락처 <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder="010-0000-0000" required {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="example@email.com" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="region"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>지역</FormLabel>
                      <FormControl>
                        <Input placeholder="서울시 강남구" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="interestProduct"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>관심상품</FormLabel>
                      <FormControl>
                        <Input placeholder="제품명 또는 서비스명" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="inquiryContent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>문의내용</FormLabel>
                    <FormControl>
                      <Textarea placeholder="상담을 원하시는 내용을 상세히 적어주세요." className="h-32 resize-none" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="space-y-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-100 dark:border-slate-800">
                <FormField
                  control={form.control}
                  name="privacyConsent"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="font-medium cursor-pointer">
                          개인정보 수집 및 이용에 동의합니다. <span className="text-destructive">*</span>
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="marketingConsent"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="font-medium cursor-pointer">
                          마케팅 정보 수신에 동의합니다. (선택)
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" className="w-full h-12 text-lg font-medium" disabled={submitInquiry.isPending}>
                {submitInquiry.isPending ? "등록 중..." : "상담 신청하기"}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center text-center text-xs text-slate-400 pb-8 pt-4">
          입력하신 정보는 상담 신청 및 고객 응대를 위해 수집되며, 동의 없이 제3자에게 제공되지 않습니다.
        </CardFooter>
      </Card>
    </div>
  );
}
