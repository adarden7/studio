'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ServiceCompositionCharts } from './service-composition-charts';
import { ContentDeepDiveTable } from './content-deep-dive-table';
import { EngagementChart } from './engagement-chart';
import { useEffect, useState } from 'react';

type DashboardProps = {
  data: AnalyzedVideo[];
  onUpdateChannels: () => void;
};

export function Dashboard({ data, onUpdateChannels }: DashboardProps) {
  const [primaryChannelId, setPrimaryChannelId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedChannels = localStorage.getItem('worship-insights-channels');
      if (savedChannels) {
        const ids = JSON.parse(savedChannels);
        if (Array.isArray(ids) && ids.length > 0) {
          setPrimaryChannelId(ids[0]);
        }
      }
    } catch (e) {
      console.error('Failed to get primary channel from local storage', e);
    }
  }, []);


  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        <Button onClick={onUpdateChannels} variant="outline">Update Channels</Button>
      </div>

      {primaryChannelId && (
        <div className="grid grid-cols-1 gap-8">
          <ServiceCompositionCharts data={data} primaryChannelId={primaryChannelId} />
          <ContentDeepDiveTable data={data} />
          <EngagementChart data={data} />
        </div>
      )}
    </div>
  );
}
