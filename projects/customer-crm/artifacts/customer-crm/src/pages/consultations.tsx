import { useState } from "react";
import { useListConsultations } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Consultations() {
  const [scope, setScope] = useState("all");
  const { data: consultations, isLoading } = useListConsultations({ scope });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">상담 이력</h2>
      </div>

      <Tabs value={scope} onValueChange={setScope} className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">전체 내역</TabsTrigger>
          <TabsTrigger value="today">오늘 연락</TabsTrigger>
          <TabsTrigger value="upcoming">예정 고객</TabsTrigger>
        </TabsList>

        <div className="border rounded-md bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>상담일시</TableHead>
                <TableHead>고객명</TableHead>
                <TableHead>상담유형</TableHead>
                <TableHead>상담내용</TableHead>
                <TableHead>상담자</TableHead>
                <TableHead>다음연락예정일</TableHead>
                <TableHead>결과</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!isLoading && consultations?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">상담 내역이 없습니다.</TableCell>
                </TableRow>
              )}
              {consultations?.map((consultation) => (
                <TableRow key={consultation.id}>
                  <TableCell>{new Date(consultation.consultationDate).toLocaleString()}</TableCell>
                  <TableCell className="font-medium">{consultation.customerName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{consultation.consultationType}</Badge>
                  </TableCell>
                  <TableCell className="max-w-md truncate">{consultation.content}</TableCell>
                  <TableCell>{consultation.consultant}</TableCell>
                  <TableCell>{consultation.nextContactDate ? new Date(consultation.nextContactDate).toLocaleDateString() : "-"}</TableCell>
                  <TableCell>{consultation.result || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Tabs>
    </div>
  );
}