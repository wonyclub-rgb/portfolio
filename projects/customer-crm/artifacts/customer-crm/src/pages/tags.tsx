import { useState } from "react";
import { useListTags, useCreateTag, useDeleteTag } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Tag as TagIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListTagsQueryKey } from "@workspace/api-client-react";

export default function Tags() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: tags, isLoading } = useListTags();
  
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");

  const createTag = useCreateTag({
    mutation: {
      onSuccess: () => {
        setNewTagName("");
        toast({ title: "태그 생성됨" });
        queryClient.invalidateQueries({ queryKey: getListTagsQueryKey() });
      }
    }
  });

  const deleteTag = useDeleteTag({
    mutation: {
      onSuccess: () => {
        toast({ title: "태그 삭제됨" });
        queryClient.invalidateQueries({ queryKey: getListTagsQueryKey() });
      }
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    createTag.mutate({ data: { name: newTagName, color: newTagColor } });
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">태그 관리</h2>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">태그 이름</label>
                  <Input 
                    value={newTagName} 
                    onChange={(e) => setNewTagName(e.target.value)} 
                    placeholder="예: VVIP" 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">색상</label>
                  <div className="flex gap-2">
                    <Input 
                      type="color" 
                      value={newTagColor} 
                      onChange={(e) => setNewTagColor(e.target.value)} 
                      className="w-16 h-10 p-1" 
                    />
                    <Input 
                      type="text" 
                      value={newTagColor} 
                      onChange={(e) => setNewTagColor(e.target.value)} 
                      className="flex-1" 
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createTag.isPending}>
                  <Plus className="w-4 h-4 mr-2" /> 새 태그 추가
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tags?.map((tag) => (
              <Card key={tag.id} className="overflow-hidden border-slate-200">
                <div className="h-2 w-full" style={{ backgroundColor: tag.color }} />
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TagIcon className="w-4 h-4 text-slate-400" />
                    <div>
                      <div className="font-medium">{tag.name}</div>
                      <div className="text-xs text-slate-500">{tag.customerCount}명</div>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-slate-400 hover:text-red-500 h-8 w-8"
                    onClick={() => deleteTag.mutate({ id: tag.id })}
                    disabled={deleteTag.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}