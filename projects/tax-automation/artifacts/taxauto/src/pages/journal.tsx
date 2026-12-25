import React, { useState } from "react";
import { useListJournalEntries, useUpdateJournalEntry, useConfirmJournalEntry, useListCustomers } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import Papa from "papaparse";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Download, Check, Edit2, Loader2, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

export default function Journal() {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [editAccount, setEditAccount] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: customers } = useListCustomers();
  const { data: entries, isLoading } = useListJournalEntries(
    { 
      customerId: selectedCustomerId && selectedCustomerId !== "all" ? parseInt(selectedCustomerId, 10) : undefined,
      month: selectedMonth || undefined
    },
    { query: { queryKey: ["/api/journal-entries", selectedCustomerId, selectedMonth] } }
  );

  const updateEntry = useUpdateJournalEntry();
  const confirmEntry = useConfirmJournalEntry();

  const handleExportCSV = () => {
    if (!entries || entries.length === 0) return;
    
    const csvData = entries.map(e => ({
      '거래일자': e.txDate,
      '가맹점명': e.merchant,
      '사용금액': e.amount,
      '공급가액': e.supplyAmount,
      '부가세': e.vat,
      '차변 계정(추천)': e.account,
      '대변 계정': e.creditAccount,
      '적요': e.description,
      '상태': e.status,
      '신뢰도(%)': e.confidence
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `journal_entries_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveEdit = () => {
    if (!editingEntry) return;
    updateEntry.mutate({
      id: editingEntry.id,
      data: {
        account: editAccount,
        description: editDesc
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
        setEditingEntry(null);
        toast({ title: "계정과목이 수정되었습니다." });
      }
    });
  };

  const handleConfirm = (id: number) => {
    confirmEntry.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
        toast({ title: "분개가 확정되었습니다." });
      }
    });
  };

  const getStatusBadge = (entry: any) => {
    if (entry.status === '확정완료') {
      return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-0">확정완료</Badge>;
    }
    if (entry.needsReview || entry.status === '검토필요') {
      return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200 border-0">검토필요</Badge>;
    }
    return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 border-0">분개완료</Badge>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI 자동분개 결과</h1>
          <p className="text-slate-500 mt-1">AI가 추천한 계정과목을 검토하고 확정합니다.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
            <SelectTrigger className="w-[180px] bg-white">
              <SelectValue placeholder="모든 고객사" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 고객사</SelectItem>
              {customers?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-[150px] bg-white"
          />
          <Button variant="outline" onClick={handleExportCSV} disabled={!entries || entries.length === 0} className="bg-white">
            <Download className="w-4 h-4 mr-2" /> CSV 다운로드
          </Button>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[100px]">거래일자</TableHead>
                <TableHead>가맹점명</TableHead>
                <TableHead className="text-right">사용금액</TableHead>
                <TableHead className="text-right">공급가액</TableHead>
                <TableHead className="text-right">부가세</TableHead>
                <TableHead>추천 계정과목 (차변)</TableHead>
                <TableHead>대변 계정</TableHead>
                <TableHead>적요</TableHead>
                <TableHead className="text-center">신뢰도</TableHead>
                <TableHead className="text-center">상태</TableHead>
                <TableHead className="text-right w-[140px]">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    데이터를 불러오는 중입니다...
                  </TableCell>
                </TableRow>
              ) : !entries || entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-slate-500">
                    조회된 분개 내역이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-slate-50/50">
                    <TableCell className="text-xs">{entry.txDate}</TableCell>
                    <TableCell className="font-medium text-sm">
                      <div className="flex items-center gap-1.5">
                        {entry.merchant}
                        {entry.isRecurring && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-slate-200 bg-slate-100 text-slate-500">반복</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatCurrency(entry.totalAmount || entry.amount)}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-500">{formatCurrency(entry.supplyAmount)}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-500">{formatCurrency(entry.vat)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-primary">{entry.account}</span>
                        {entry.status !== '확정완료' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-slate-400 hover:text-primary"
                            onClick={() => {
                              setEditingEntry(entry);
                              setEditAccount(entry.account);
                              setEditDesc(entry.description);
                            }}
                          >
                            <Edit2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{entry.creditAccount}</TableCell>
                    <TableCell className="text-sm text-slate-600 truncate max-w-[150px]" title={entry.description}>{entry.description}</TableCell>
                    <TableCell className="text-center">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        entry.confidence >= 90 ? 'text-green-600 bg-green-50' : 
                        entry.confidence >= 70 ? 'text-blue-600 bg-blue-50' : 
                        'text-amber-600 bg-amber-50'
                      }`}>
                        {entry.confidence}%
                      </span>
                    </TableCell>
                    <TableCell className="text-center">{getStatusBadge(entry)}</TableCell>
                    <TableCell className="text-right">
                      {entry.status !== '확정완료' ? (
                        <Button 
                          size="sm" 
                          onClick={() => handleConfirm(entry.id)}
                          className="bg-primary hover:bg-primary/90 h-8"
                          disabled={confirmEntry.isPending}
                        >
                          <Check className="w-3 h-3 mr-1" /> 확정
                        </Button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 px-2">완료됨</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!editingEntry} onOpenChange={(open) => !open && setEditingEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>계정과목 수정</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">가맹점명</label>
              <div className="text-sm p-2 bg-slate-50 rounded-md border border-slate-100">{editingEntry?.merchant}</div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">계정과목</label>
              <Input value={editAccount} onChange={e => setEditAccount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">적요</label>
              <Input value={editDesc} onChange={e => setEditDesc(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingEntry(null)}>취소</Button>
            <Button onClick={handleSaveEdit} disabled={updateEntry.isPending}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
