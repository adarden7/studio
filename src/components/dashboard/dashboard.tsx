'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ServiceCompositionCharts } from './service-composition-charts';
import { ContentDeepDiveTable } from './content-deep-dive-table';
import { EngagementChart } from './engagement-chart';

type DashboardProps = {
  data: AnalyzedVideo[];
  onUpdateChannels: () => void;
};

export function Dashboard({ data, onUpdateChannels }: DashboardProps) {
  // Determine primary channel from the first entry in the user's list.
  // We find which channelId from the data was first in that list.
  const primaryChannelId = data.length > 0 ? data[0].channel.id : '';

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        <Button onClick={onUpdateChannels} variant="outline">Update Channels</Button>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <ServiceCompositionCharts data={data} primaryChannelId={primaryChannelId} />
        <ContentDeepDiveTable data={data} />
        <EngagementChart data={data} />
      </div>
    </div>
  );
}
