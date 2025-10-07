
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
import { getWeek } from 'date-fns';

type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends';

type DashboardProps = {
  data: AnalyzedVideo[];
  activeView: AnalysisView;
  onBack: () => void;
};

export function Dashboard({ data, activeView, onBack }: DashboardProps) {
  const [primaryChannelId, setPrimaryChannelId] = useState<string | null>(null);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [numberOfWeeks, setNumberOfWeeks] = useState(5);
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
    // Get the unique week keys from the data and sort them to find the most recent ones.
    const allWeekKeys = [...new Set(data.map(video => {
        const date = new Date(video.uploadDate);
        const weekNumber = getWeek(date, { weekStartsOn: 1 });
        const year = date.getFullYear();
        return `${year}-W${weekNumber.toString().padStart(2, '0')}`;
    }))].sort().reverse();
    
    // Select the top N weeks based on the slider
    const selectedWeekKeys = new Set(allWeekKeys.slice(0, numberOfWeeks));

    // Filter the services to only include those in the selected weeks
    let services = data.filter(video => {
        const date = new Date(video.uploadDate);
        const weekNumber = getWeek(date, { weekStartsOn: 1 });
        const year = date.getFullYear();
        const weekKey = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
        return selectedWeekKeys.has(weekKey);
    });

    // When NOT in compare mode, always filter to the primary channel.
    if (!isCompareMode && primaryChannelId) {
      services = services.filter(video => video.channel.id === primaryChannelId);
    }
    
    return services.sort((a,b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  }, [data, isCompareMode, primaryChannelId, numberOfWeeks]);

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
          <Label htmlFor="week-count-slider">Number of Weeks to Analyze: {numberOfWeeks}</Label>
          <Slider
            id="week-count-slider"
            min={1}
            max={12}
            step={1}
            value={[numberOfWeeks]}
            onValueChange={(value) => setNumberOfWeeks(value[0])}
          />
        </div>
      </div>

      {filteredData.length > 0 && (
        <div className="grid grid-cols-1 gap-8">
          {(activeView === 'all' || activeView === 'scorecard') && <FmwScorecardWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'structure') && <ServiceStructureTable data={filteredData} />}
          {(activeView === 'all' || activeView === 'deep-dive') && <ContentDeepDiveTable data={filteredData} />}
          {(activeView === 'all' || activeView === 'trends') && channelData.map(channel => (
            <ServiceBreakdownChart 
              key={channel.id}
              channelName={channel.name}
              data={channel.videos}
              allServicesData={data} // Pass all data for calculating global averages
            />
          ))}
          {(activeView === 'all' || activeView === 'song-trends') && <SongListWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'engagement') && <EngagementChart data={filteredData} isCompareMode={isCompareMode} />}
        </div>
      )}
    </div>
  );
}
