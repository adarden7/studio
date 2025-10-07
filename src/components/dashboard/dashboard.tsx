

'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ContentDeepDiveTable } from './content-deep-dive-table';
import { EngagementChart } from './engagement-chart';
import { useEffect, useState, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SongListWidget } from './song-list-widget';
import { ServiceStructureTable } from './service-structure-table';
import { FmwScorecardWidget } from './fmw-scorecard-widget';
import { ServiceBreakdownChart } from './service-breakdown-chart';
import { ArrowLeft } from 'lucide-react';
import { SegmentTrendChart } from './segment-trend-chart';


type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends';

type DashboardProps = {
  data: AnalyzedVideo[];
  activeView: AnalysisView;
  onBack: () => void;
};

export function Dashboard({ data, activeView, onBack }: DashboardProps) {
  const [primaryChannelId, setPrimaryChannelId] = useState<string | null>(null);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [numberOfServices, setNumberOfServices] = useState(10);
  const [isSingleChannel, setIsSingleChannel] = useState(false);

  const uniqueChannels = useMemo(() => {
    const seen = new Set<string>();
    return data.reduce((acc, video) => {
      if (!seen.has(video.channel.id)) {
        seen.add(video.channel.id);
        acc.push(video.channel);
      }
      return acc;
    }, [] as { id: string; name: string; avatarUrl: string }[]).sort((a,b) => a.name.localeCompare(b.name));
  }, [data]);
  
  const uniqueChannelIds = useMemo(() => uniqueChannels.map(c => c.id), [uniqueChannels]);

  useEffect(() => {
    const isSingle = uniqueChannelIds.length <= 1;
    setIsSingleChannel(isSingle);
    
    // If it's a single channel, force compare mode off.
    if (isSingle) {
      setIsCompareMode(false);
    }

    // Set a primary channel if one isn't set or the old one is gone
    if (isSingle) {
      setPrimaryChannelId(uniqueChannelIds[0] || null);
    } else if (!primaryChannelId || !uniqueChannelIds.includes(primaryChannelId)) {
      setPrimaryChannelId(uniqueChannelIds[0] || null);
    }
  }, [uniqueChannelIds, primaryChannelId]);

  const filteredData = useMemo(() => {
    // Data is already sorted by date descending from the parent
    const servicesByDate = data.slice(0, numberOfServices);

    if (!isCompareMode && primaryChannelId) {
      // In single channel mode, we still want to show the number of services requested,
      // so we filter all data for the primary channel first, then slice.
      return data.filter(video => video.channel.id === primaryChannelId).slice(0, numberOfServices);
    }
    
    return servicesByDate;
  }, [data, isCompareMode, primaryChannelId, numberOfServices]);
  
  const allServicesData = useMemo(() => {
       if (!isCompareMode && primaryChannelId) {
            return data.filter(video => video.channel.id === primaryChannelId);
       }
       return data;
  }, [data, isCompareMode, primaryChannelId]);


  // Data for multi-chart display
  const channelData = useMemo(() => {
    return uniqueChannels.map(channel => ({
      ...channel,
      videos: filteredData
        .filter(video => video.channel.id === channel.id)
        .sort((a, b) => new Date(a.uploadDate).getTime() - new Date(b.uploadDate).getTime()),
    })).filter(c => c.videos.length > 0);
  }, [filteredData, uniqueChannels]);

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        </div>
        <Button variant="outline" onClick={onBack}><ArrowLeft />Back to Selection</Button>
      </div>

      <div className="flex flex-col space-y-4 rounded-lg border bg-card p-4">
        <div className="flex items-center space-x-2">
            <Switch id="compare-mode" checked={isCompareMode} onCheckedChange={setIsCompareMode} disabled={isSingleChannel} />
            <Label htmlFor="compare-mode">Compare All Channels</Label>
        </div>
        <div className="grid gap-2 pt-2">
          <Label htmlFor="service-count-slider">Number of Services to Analyze: {numberOfServices}</Label>
          <Slider
            id="service-count-slider"
            min={1}
            max={data.length}
            step={1}
            value={[numberOfServices]}
            onValueChange={(value) => setNumberOfServices(value[0])}
          />
        </div>
      </div>

      {filteredData.length > 0 && (
        <div className="grid grid-cols-1 gap-8">
          {(activeView === 'all' || activeView === 'scorecard') && <FmwScorecardWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'structure') && <ServiceStructureTable data={filteredData} />}
          {(activeView === 'all' || activeView === 'deep-dive') && <ContentDeepDiveTable data={filteredData} />}
          {(activeView === 'all' || activeView === 'trends') && (
            <SegmentTrendChart data={allServicesData} />
          )}
          {(activeView === 'all' || activeView === 'song-trends') && <SongListWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'engagement') && <EngagementChart data={filteredData} isCompareMode={isCompareMode} />}
        </div>
      )}
    </div>
  );
}
