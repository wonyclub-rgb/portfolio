import { useState } from "react";
import { useParams } from "wouter";
import { useGetMobileContents } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { FileText, X } from "lucide-react";
import type { HealthContent } from "@workspace/api-client-react";

export function MobileContents() {
  const params = useParams();
  const id = Number(params.id || "1");
  const { data: contents, isLoading } = useGetMobileContents(id);
  const [selectedContent, setSelectedContent] = useState<HealthContent | null>(null);

  if (isLoading) return <div className="p-6">로딩 중...</div>;

  const groupedContents = contents?.reduce((acc, content) => {
    if (!acc[content.contentType]) acc[content.contentType] = [];
    acc[content.contentType].push(content);
    return acc;
  }, {} as Record<string, typeof contents>) || {};

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="bg-white px-6 py-4 border-b sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">맞춤 건강정보</h1>
      </div>

      <div className="p-5">
        {contents?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FileText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
            <p className="font-medium text-lg">추천 건강정보가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedContents).map(([type, items]) => (
              <div key={type}>
                <h2 className="text-lg font-bold text-gray-800 mb-3 ml-1">{type}</h2>
                <div className="space-y-3">
                  {items.map(content => (
                    <Card key={content.id} className="border-none shadow-sm active:scale-[0.98] transition-transform cursor-pointer" onClick={() => setSelectedContent(content)}>
                      <CardContent className="p-4 flex gap-4">
                        <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                          <FileText className="w-8 h-8 text-primary opacity-50" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="text-xs font-bold text-primary mb-1">{content.category}</div>
                          <div className="font-bold text-gray-900 leading-snug line-clamp-2">{content.title}</div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Drawer open={!!selectedContent} onOpenChange={(open) => !open && setSelectedContent(null)}>
        <DrawerContent className="max-h-[85vh]">
          <div className="flex justify-between items-center px-4 pt-4 pb-2 border-b">
            <div className="text-primary font-bold text-sm">{selectedContent?.category} &gt; {selectedContent?.contentType}</div>
            <DrawerClose asChild><Button variant="ghost" size="icon"><X className="h-5 w-5" /></Button></DrawerClose>
          </div>
          <DrawerHeader>
            <DrawerTitle className="text-xl leading-snug">{selectedContent?.title}</DrawerTitle>
          </DrawerHeader>
          <div className="p-4 overflow-y-auto whitespace-pre-wrap text-gray-700 leading-relaxed text-sm">
            {selectedContent?.body}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
