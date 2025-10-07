
'use client';

import { useState, useMemo } from 'react';
import type { SelectableVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import Image from 'next/image';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { parse as parseDuration } from 'tinyduration';
import { RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { List } from 'lucide-react';

type VideoSelectionProps = {
  videos: SelectableVideo[];
  onAnalyze: (selectedVideoIds: string[]) => void;
  onCancel: () => void;
  onRefresh: () => void;
};

type DurationFilter = 'all' | 'under60' | 'over60';
type SelectionStep = 'selecting' | 'confirming';

export function VideoSelection({ videos, onAnalyze, onCancel, onRefresh }: VideoSelectionProps) {
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');
  const [step, setStep] = useState<SelectionStep>('selecting');

  const filteredVideos = useMemo(() => {
    if (durationFilter === 'all') {
      return videos;
    }
    return videos.filter(video => {
      if (!video.duration) return false;
      try {
        const durationObj = parseDuration(video.duration);
        const totalMinutes = (durationObj.hours || 0) * 60 + (durationObj.minutes || 0) + (durationObj.seconds || 0) / 60;
        if (durationFilter === 'under60') return totalMinutes < 60;
        if (durationFilter === 'over60') return totalMinutes >= 60;
        return true;
      } catch (e) {
        console.error('Error parsing duration:', video.duration, e);
        return false;
      }
    });
  }, [videos, durationFilter]);
  
  const selectedVideoDetails = useMemo(() => {
    return videos.filter(v => selectedVideoIds.includes(v.id));
  }, [videos, selectedVideoIds]);

  const handleToggle = (videoId: string) => {
    setSelectedVideoIds(prev =>
      prev.includes(videoId)
        ? prev.filter(id => id !== videoId)
        : [...prev, videoId]
    );
  };

  const handleToggleAll = () => {
    if (selectedVideoIds.length === filteredVideos.length) {
      setSelectedVideoIds([]);
    } else {
      setSelectedVideoIds(filteredVideos.map(v => v.id));
    }
  };

  const handleConfirmClick = () => {
    if (selectedVideoIds.length > 0) {
      setStep('confirming');
    }
  };
  
  const handleAnalyzeClick = () => {
    onAnalyze(selectedVideoIds);
  }

  if (step === 'confirming') {
    return (
       <Card className="w-full max-w-4xl mx-auto animate-in fade-in-50 duration-500">
         <CardHeader>
           <CardTitle>Confirm Selection</CardTitle>
           <CardDescription>
             You are about to analyze the following {selectedVideoDetails.length} service(s).
           </CardDescription>
         </CardHeader>
         <CardContent>
            <Alert>
                <List className="h-4 w-4" />
                <AlertTitle>Services to be Analyzed</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-5 mt-2 text-sm">
                    {selectedVideoDetails.map(video => (
                        <li key={video.id}>
                          {video.title} ({format(new Date(video.uploadDate), 'MMM d')})
                          <p className="font-mono text-xs text-muted-foreground">{video.id}</p>
                        </li>
                    ))}
                  </ul>
                </AlertDescription>
            </Alert>
         </CardContent>
         <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => setStep('selecting')}>Back</Button>
            <Button onClick={handleAnalyzeClick}>
              Proceed to Analyze
            </Button>
         </CardFooter>
       </Card>
    )
  }


  return (
    <Card className="w-full max-w-4xl mx-auto animate-in fade-in-50 duration-500">
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Select Services to Analyze</CardTitle>
                <CardDescription>
                Found {videos.length} videos from the last 30 days. Select the services you want to include in the analysis.
                </CardDescription>
            </div>
            <Button variant="outline" size="icon" onClick={onRefresh} aria-label="Refresh video list">
                <RefreshCw className="h-4 w-4" />
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border-b">
            <div className="flex items-center space-x-2">
                <Checkbox
                    id="toggle-all"
                    checked={selectedVideoIds.length > 0 && selectedVideoIds.length === filteredVideos.length}
                    onCheckedChange={handleToggleAll}
                />
                <Label htmlFor="toggle-all" className="font-semibold">
                    Select All ({selectedVideoIds.length} / {filteredVideos.length})
                </Label>
            </div>
            <div className="flex items-center space-x-4 mt-4 sm:mt-0">
                <Label className="font-semibold">Duration:</Label>
                 <RadioGroup defaultValue="all" onValueChange={(value: DurationFilter) => setDurationFilter(value)} className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="all" id="d-all" />
                        <Label htmlFor="d-all">All</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="under60" id="d-under60" />
                        <Label htmlFor="d-under60">Under 60 min</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="over60" id="d-over60" />
                        <Label htmlFor="d-over60">Over 60 min</Label>
                    </div>
                </RadioGroup>
            </div>
        </div>
        <ScrollArea className="h-96">
          <div className="p-4 space-y-4">
            {filteredVideos.map(video => (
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
        <Button onClick={handleConfirmClick} disabled={selectedVideoIds.length === 0}>
          Analyze {selectedVideoIds.length} Selected Service{selectedVideoIds.length !== 1 ? 's' : ''}
        </Button>
      </CardFooter>
    </Card>
  );
}
