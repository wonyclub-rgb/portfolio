import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListCustomers } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Customers() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const { data: customers, isLoading } = useListCustomers({ name: search || undefined });

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case "A등급": return "bg-blue-100 text-blue-800 border-blue-200";
      case "B등급": return "bg-green-100 text-green-800 border-green-200";
      case "C등급": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "D등급": return "bg-slate-100 text-slate-800 border-slate-200";
      default: return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "상담대기": return "bg-yellow-100 text-yellow-800";
      case "상담진행": return "bg-blue-100 text-blue-800";
      case "계약완료": return "bg-green-100 text-green-800";
      case "실패": return "bg-red-100 text-red-800";
      default: return "bg-slate-100 text-slate-800";
    }
  };

  const downloadCSV = () => {
    if (!customers || customers.length === 0) return;
    
    const headers = ["고객번호", "이름", "연락처", "이메일", "지역", "유입경로", "관심상품", "고객등급", "상담상태", "영업단계", "담당자", "등록일"];
    
    const csvContent = [
      headers.join(","),
      ...customers.map(c => [
        c.customerCode,
        `"${c.name}"`,
        `"${c.phone}"`,
        `"${c.email || ""}"`,
        `"${c.region || ""}"`,
        `"${c.source || ""}"`,
        `"${c.interestProduct || ""}"`,
        c.customerGrade,
        c.consultationStatus,
        c.salesStage,
        `"${c.manager || ""}"`,
        new Date(c.createdAt).toLocaleDateString()
      ].join(","))
    ].join("\n");
    
    const bom = "\uFEFF";
    const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `customers_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">고객 관리</h2>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={downloadCSV} disabled={!customers?.length}>
            <Download className="mr-2 h-4 w-4" /> CSV 다운로드
          </Button>
          <Button onClick={() => setLocation("/customers/new")}>
            <Plus className="mr-2 h-4 w-4" /> 고객 등록
          </Button>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="이름으로 검색..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>고객번호</TableHead>
              <TableHead>이름</TableHead>
              <TableHead>연락처</TableHead>
              <TableHead>지역</TableHead>
              <TableHead>고객등급</TableHead>
              <TableHead>상담상태</TableHead>
              <TableHead>영업단계</TableHead>
              <TableHead>담당자</TableHead>
              <TableHead>등록일</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array(5).fill(0).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                </TableRow>
              ))
            ) : customers?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  검색 결과가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              customers?.map((customer) => (
                <TableRow key={customer.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => setLocation(`/customers/${customer.id}`)}>
                  <TableCell className="font-medium text-slate-500">{customer.customerCode}</TableCell>
                  <TableCell className="font-bold">{customer.name}</TableCell>
                  <TableCell>{customer.phone}</TableCell>
                  <TableCell>{customer.region || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getGradeColor(customer.customerGrade)}>
                      {customer.customerGrade}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={getStatusColor(customer.consultationStatus)}>
                      {customer.consultationStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>{customer.salesStage}</TableCell>
                  <TableCell>{customer.manager || "-"}</TableCell>
                  <TableCell>{new Date(customer.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}