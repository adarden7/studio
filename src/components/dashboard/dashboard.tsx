
'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ServiceCompositionCharts } from './service-composition-charts';
import { ContentDeepDiveTable } from './content-deep-dive-table';
import { EngagementChart } from './engagement-chart';
import { useEffect, useState, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SongListWidget } from './song-list-widget';
import { ServiceStructureWidget } from './service-structure-widget';
import { FmwScorecardWidget } from './fmw-scorecard-widget';
import { Loader2, RefreshCw } from 'lucide-react';

type AnalysisView = 'all' | 'composition' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard';

type DashboardProps = {
  data: AnalyzedVideo[];
  onUpdateChannels: () => void;
  onRefreshData: () => void;
  activeView: AnalysisView;
  isUpdating: boolean;
};

export function Dashboard({ data, onUpdateChannels, onRefreshData, activeView, isUpdating }: DashboardProps) {
  const [primaryChannelId, setPrimaryChannelId] = useState<string | null>(null);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [numberOfServices, setNumberOfServices] = useState(5);
  const [isSingleChannel, setIsSingleChannel] = useState(false);

  const uniqueChannelIds = useMemo(() => [...new Set(data.map(video => video.channel.id))], [data]);

  useEffect(() => {
    const isSingle = uniqueChannelIds.length === 1;
    setIsSingleChannel(isSingle);
    
    // Set compare mode based on number of channels
    setIsCompareMode(!isSingle);

    // Set a primary channel if one isn't set or the old one is gone
    if (isSingle) {
      setPrimaryChannelId(uniqueChannelIds[0]);
    } else if (!primaryChannelId || !uniqueChannelIds.includes(primaryChannelId)) {
      setPrimaryChannelId(uniqueChannelIds[0] || null);
    }
  }, [uniqueChannelIds, primaryChannelId]);

  const filteredData = useMemo(() => {
    let services = data;
    // When NOT in compare mode, always filter to the primary channel.
    if (!isCompareMode && primaryChannelId) {
      services = data.filter(video => video.channel.id === primaryChannelId);
    }
    
    // When NOT in compare mode and it's a single channel analysis, apply the service count slider
    if (!isCompareMode && isSingleChannel) {
        // Sort by date before slicing
        return services.sort((a,b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()).slice(0, numberOfServices);
    }

    return services;
  }, [data, isSingleChannel, isCompareMode, primaryChannelId, numberOfServices]);


  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        </div>
        <div className="flex gap-2">
          <Button onClick={onRefreshData} variant="outline" disabled={isUpdating}>
            {isUpdating ? <Loader2 className="mr-2 animate-spin" /> : <RefreshCw className="mr-2" />}
            Refresh Data
          </Button>
          <Button onClick={onUpdateChannels} variant="outline">Update Channels</Button>
        </div>
      </div>

      <div className="flex flex-col space-y-4 rounded-lg border bg-card p-4">
        <div className="flex items-center space-x-2">
            <Switch id="compare-mode" checked={isCompareMode} onCheckedChange={setIsCompareMode} disabled={isSingleChannel} />
            <Label htmlFor="compare-mode">Compare All Channels</Label>
        </div>
        {!isCompareMode && isSingleChannel && (
          <div className="grid gap-2 pt-2">
            <Label htmlFor="service-count-slider">Number of Services to Analyze: {numberOfServices}</Label>
            <Slider
              id="service-count-slider"
              min={1}
              max={10}
              step={1}
              value={[numberOfServices]}
              onValueChange={(value) => setNumberOfServices(value[0])}
            />
          </div>
        )}
      </div>

      {filteredData.length > 0 && (
        <div className="grid grid-cols-1 gap-8">
          {(activeView === 'all' || activeView === 'scorecard') && <FmwScorecardWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'composition') && primaryChannelId && <ServiceCompositionCharts data={filteredData} primaryChannelId={primaryChannelId} isCompareMode={isCompareMode} />}
          {(activeView === 'all' || activeView === 'structure') && <ServiceStructureWidget data={filteredData} isCompareMode={isCompareMode} />}
          {(activeView === 'all' || activeView === 'deep-dive') && <ContentDeepDiveTable data={filteredData} />}
          {(activeView === 'all' || activeView === 'song-trends') && <SongListWidget data={filteredData} />}
          {(activeView === 'all' || activeView === 'engagement') && <EngagementChart data={filteredData} isCompareMode={isCompareMode} />}
        </div>
      )}
    </div>
  );
}

    