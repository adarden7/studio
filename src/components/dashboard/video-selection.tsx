
'use client';

import { useState } from 'react';
import type { SelectableVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import Image from 'next/image';

type VideoSelectionProps = {
  videos: SelectableVideo[];
  onAnalyze: (selectedVideoIds: string[]) => void;
  onCancel: () => void;
};

export function VideoSelection({ videos, onAnalyze, onCancel }: VideoSelectionProps) {
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);

  const handleToggle = (videoId: string) => {
    setSelectedVideoIds(prev =>
      prev.includes(videoId)
        ? prev.filter(id => id !== videoId)
        : [...prev, videoId]
    );
  };

  const handleToggleAll = () => {
    if (selectedVideoIds.length === videos.length) {
      setSelectedVideoIds([]);
    } else {
      setSelectedVideoIds(videos.map(v => v.id));
    }
  };

  const handleAnalyzeClick = () => {
    if (selectedVideoIds.length > 0) {
      onAnalyze(selectedVideoIds);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto animate-in fade-in-50 duration-500">
      <CardHeader>
        <CardTitle>Select Services to Analyze</CardTitle>
        <CardDescription>
          Found {videos.length} videos from the last 30 days. Select the services you want to include in the analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-2 p-4 border-b">
            <Checkbox
                id="toggle-all"
                checked={selectedVideoIds.length > 0 && selectedVideoIds.length === videos.length}
                onCheckedChange={handleToggleAll}
            />
            <Label htmlFor="toggle-all" className="font-semibold">
                Select All ({selectedVideoIds.length} / {videos.length})
            </Label>
        </div>
        <ScrollArea className="h-96">
          <div className="p-4 space-y-4">
            {videos.map(video => (
              <div key={video.id} className="flex items-start space-x-4">
                <Checkbox
                  id={`video-${video.id}`}
                  checked={selectedVideoIds.includes(video.id)}
                  onCheckedChange={() => handleToggle(video.id)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label htmlFor={`video-${video.id}`} className="font-medium cursor-pointer">
                    {video.title}
                  </Label>
                  <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                    <Image src={video.channel.avatarUrl} alt={video.channel.name} width={16} height={16} className="rounded-full" />
                    <span>{video.channel.name}</span>
                    <span>&bull;</span>
                    <span>{format(new Date(video.uploadDate), 'MMM d, yyyy')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button onClick={handleAnalyzeClick} disabled={selectedVideoIds.length === 0}>
          Analyze {selectedVideoIds.length} Selected Service{selectedVideoIds.length !== 1 ? 's' : ''}
        </Button>
      </CardFooter>
    </Card>
  );
}
