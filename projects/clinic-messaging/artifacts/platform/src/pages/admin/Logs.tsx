import { useState } from "react";
import {
  useListMessageLogs,
  useCreateMessageLog,
  useUpdateMessageLog,
  useDeleteMessageLog,
  useListPatients,
  getListMessageLogsQueryKey,
} from "@workspace/api-client-react";
import type { MessageLog } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const messageTypes = [
  "예약 확정 알림",
  "하루 전 리마인드",
  "당일 리마인드",
  "예약 변경 안내",
  "예약 취소 안내",
  "노쇼 안내",
  "건강정보",
  "복약 안내",
];
const channels = ["카카오 알림톡", "SMS", "푸시알림"];
const statuses = ["대기", "성공", "실패"];

type FormState = {
  patientId: number;
  messageType: string;
  channel: string;
  content: string;
  status: string;
  isRead: boolean;
  sentAt: string;
};

const emptyForm: FormState = {
  patientId: 0,
  messageType: messageTypes[0],
  channel: channels[0],
  content: "",
  status: statuses[1],
  isRead: false,
  sentAt: "",
};

function isoToInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function inputToIso(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

export function Logs() {
  const [statusFilter, setStatusFilter] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selected, setSelected] = useState<MessageLog | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const { data: logs, isLoading } = useListMessageLogs(statusFilter ? { status: statusFilter } : {});
  const { data: patients } = useListPatients({});
  const createLog = useCreateMessageLog();
  const updateLog = useUpdateMessageLog();
  const deleteLog = useDeleteMessageLog();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListMessageLogsQueryKey() });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "성공":
        return "bg-green-100 text-green-800 border-green-200";
      case "대기":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "실패":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "";
    }
  };

  const openCreate = () => {
    setForm({ ...emptyForm, patientId: patients?.[0]?.id ?? 0 });
    setIsCreateOpen(true);
  };

  const openEdit = (log: MessageLog) => {
    setSelected(log);
    setForm({
      patientId: log.patientId,
      messageType: log.messageType,
      channel: log.channel,
      content: log.content,
      status: log.status,
      isRead: log.isRead,
      sentAt: isoToInput(log.sentAt),
    });
    setIsEditOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId) {
      toast({ title: "환자를 선택해주세요.", variant: "destructive" });
      return;
    }
    createLog.mutate(
      {
        data: {
          patientId: form.patientId,
          messageType: form.messageType,
          channel: form.channel,
          content: form.content,
          status: form.status,
          isRead: form.isRead,
          sentAt: inputToIso(form.sentAt),
        },
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          invalidate();
          toast({ title: "발송 이력이 추가되었습니다." });
        },
      },
    );
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    updateLog.mutate(
      {
        id: selected.id,
        data: {
          patientId: form.patientId,
          messageType: form.messageType,
          channel: form.channel,
          content: form.content,
          status: form.status,
          isRead: form.isRead,
          sentAt: inputToIso(form.sentAt),
        },
      },
      {
        onSuccess: () => {
          setIsEditOpen(false);
          invalidate();
          toast({ title: "발송 이력이 수정되었습니다." });
        },
      },
    );
  };

  const handleDelete = () => {
    if (!selected) return;
    deleteLog.mutate(
      { id: selected.id },
      {
        onSuccess: () => {
          setIsDeleteOpen(false);
          invalidate();
          toast({ title: "발송 이력이 삭제되었습니다." });
        },
      },
    );
  };

  const renderFields = () => (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">환자</label>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={form.patientId}
            onChange={(e) => setForm({ ...form, patientId: Number(e.target.value) })}
          >
            <option value={0} disabled>
              환자 선택
            </option>
            {patients?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">발송 유형</label>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={form.messageType}
            onChange={(e) => setForm({ ...form, messageType: e.target.value })}
          >
            {messageTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">채널</label>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value })}
          >
            {channels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">상태</label>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">발송 시간</label>
        <Input
          type="datetime-local"
          value={form.sentAt}
          onChange={(e) => setForm({ ...form, sentAt: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">비워두면 미발송(-)으로 표시됩니다.</p>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">내용</label>
        <Textarea
          className="min-h-[120px]"
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          required
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.isRead}
          onChange={(e) => setForm({ ...form, isRead: e.target.checked })}
        />
        읽음 처리
      </label>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">발송 이력</h1>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" /> 발송 이력 추가
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>새 발송 이력 추가</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              {renderFields()}
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={createLog.isPending}>
                  추가하기
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center space-x-4 mb-4">
        <select
          className="flex h-10 w-48 rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">모든 상태</option>
          <option value="성공">성공</option>
          <option value="대기">대기</option>
          <option value="실패">실패</option>
        </select>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>환자명</TableHead>
              <TableHead>발송 유형</TableHead>
              <TableHead>채널</TableHead>
              <TableHead>발송 시간</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>내용</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  데이터를 불러오는 중입니다...
                </TableCell>
              </TableRow>
            ) : logs?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  발송 이력이 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              logs?.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-medium whitespace-nowrap">{log.patientName}</TableCell>
                  <TableCell className="whitespace-nowrap">{log.messageType}</TableCell>
                  <TableCell className="whitespace-nowrap">{log.channel}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {log.sentAt ? new Date(log.sentAt).toLocaleString("ko-KR") : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getStatusColor(log.status)}>
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-pre-wrap min-w-[280px]">
                    {log.content}
                  </TableCell>
                  <TableCell className="text-right space-x-2 whitespace-nowrap">
                    <Button variant="outline" size="sm" onClick={() => openEdit(log)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelected(log);
                        setIsDeleteOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>발송 이력 수정</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 pt-4">
            {renderFields()}
            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={updateLog.isPending}>
                수정하기
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>발송 이력 삭제</AlertDialogTitle>
            <AlertDialogDescription>정말로 이 발송 이력을 삭제하시겠습니까?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
