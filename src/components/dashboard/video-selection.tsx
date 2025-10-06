'use client';

import type { SelectableVideo } from '@/lib/types';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import Image from 'next/image';

type VideoSelectionProps = {
  videos: SelectableVideo[];
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
};

export function VideoSelection({ videos, selectedIds, setSelectedIds }: VideoSelectionProps) {

  const handleCheckedChange = (videoId: string) => {
    setSelectedIds(
      selectedIds.includes(videoId)
        ? selectedIds.filter(id => id !== videoId)
        : [...selectedIds, videoId]
    );
  };

  const selectAll = () => setSelectedIds(videos.map(v => v.id));
  const deselectAll = () => setSelectedIds([]);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <Label className="font-semibold">{selectedIds.length} of {videos.length} selected</Label>
        <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={selectAll}>Select All</Button>
            <Button variant="ghost" size="sm" onClick={deselectAll}>Deselect All</Button>
        </div>
      </div>
      <ScrollArea className="h-72 w-full rounded-md border p-4">
        <div className="space-y-4">
          {videos.map(video => (
            <div key={video.id} className="flex items-start space-x-3">
              <Checkbox
                id={video.id}
                checked={selectedIds.includes(video.id)}
                onCheckedChange={() => handleCheckedChange(video.id)}
                className="mt-1"
              />
              <div className="grid gap-1.5 leading-none">
                <label
                  htmlFor={video.id}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {video.title}
                </label>
                <div className="flex items-center gap-2">
                    <Image src={video.channel.avatarUrl} alt={video.channel.name} width={16} height={16} className="rounded-full" />
                    <p className="text-xs text-muted-foreground">
                        {video.channel.name} &middot; {new Date(video.uploadDate).toLocaleDateString()}
                    </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
