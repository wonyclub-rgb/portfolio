import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/lib/auth";
import { useLogin } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Beaker } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  username: z.string().min(1, "아이디를 입력해주세요"),
  password: z.string().min(1, "비밀번호를 입력해주세요"),
});

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          login(data);
          setLocation("/");
        },
        onError: () => {
          toast({
            title: "로그인 실패",
            description: "아이디 또는 비밀번호를 확인해주세요.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="min-h-[100dvh] flex bg-muted/30">
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 mb-4">
              <Beaker className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-3xl font-serif tracking-tight text-primary">AI Cosmetic Lab</h1>
            <p className="text-sm text-muted-foreground">
              AI 기반 피부·생활 데이터 분석 맞춤형 화장품 소재 조합 및 제조 공정 솔루션
            </p>
          </div>

          <div className="bg-card border shadow-sm rounded-xl p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>아이디</FormLabel>
                      <FormControl>
                        <Input placeholder="admin" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>비밀번호</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "로그인 중..." : "로그인"}
                </Button>
              </form>
            </Form>
          </div>

          <div className="text-center text-xs text-muted-foreground bg-muted/50 rounded-lg p-4 border border-border/50">
            <p className="font-medium mb-1">데모 계정 안내</p>
            <p>관리자: admin / demo1234</p>
            <p>사용자: user / demo5678</p>
          </div>
        </div>
      </div>
      
      {/* Decorative right side */}
      <div className="hidden lg:block lg:flex-1 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
        <div className="h-full flex items-center justify-center p-12 text-primary-foreground/80">
          <div className="max-w-lg space-y-6">
            <h2 className="text-4xl font-serif">Precise. Personal. Premium.</h2>
            <p className="text-lg font-light leading-relaxed">
              Experience the next generation of cosmetic R&D. We analyze skin conditions and lifestyle factors to formulate the perfect blend of functional ingredients, managing the entire lifecycle from concept to production.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
