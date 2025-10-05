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

type DashboardProps = {
  data: AnalyzedVideo[];
  onUpdateChannels: () => void;
};

export function Dashboard({ data, onUpdateChannels }: DashboardProps) {
  const [primaryChannelId, setPrimaryChannelId] = useState<string | null>(null);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [numberOfServices, setNumberOfServices] = useState(5);
  const [isSingleChannel, setIsSingleChannel] = useState(false);

  useEffect(() => {
    try {
      const savedChannels = localStorage.getItem('worship-insights-channels');
      if (savedChannels) {
        const ids = JSON.parse(savedChannels);
        if (Array.isArray(ids) && ids.length > 0) {
          setPrimaryChannelId(ids[0]);
          setIsSingleChannel(ids.length === 1);
          setIsCompareMode(ids.length > 1);
        }
      }
    } catch (e) {
      console.error('Failed to get primary channel from local storage', e);
    }
  }, []);

  const filteredData = useMemo(() => {
    if (isSingleChannel && !isCompareMode) {
      return data
        .filter(video => video.channel.id === primaryChannelId)
        .slice(0, numberOfServices);
    }
    return data;
  }, [data, isSingleChannel, isCompareMode, primaryChannelId, numberOfServices]);


  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        <Button onClick={onUpdateChannels} variant="outline">Update Channels</Button>
      </div>

      <div className="flex items-center space-x-2">
        <Switch id="compare-mode" checked={isCompareMode} onCheckedChange={setIsCompareMode} disabled={isSingleChannel} />
        <Label htmlFor="compare-mode">Compare Mode</Label>
      </div>

      {isSingleChannel && !isCompareMode && (
        <div className="grid gap-4">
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

      {primaryChannelId && (
        <div className="grid grid-cols-1 gap-8">
          <ServiceCompositionCharts data={filteredData} primaryChannelId={primaryChannelId} isCompareMode={isCompareMode} />
          <ContentDeepDiveTable data={filteredData} />
          <EngagementChart data={filteredData} isCompareMode={isCompareMode} />
        </div>
      )}
    </div>
  );
}
