

'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ContentDeepDiveTable } from './content-deep-dive-table';
import { EngagementChart } from './engagement-chart';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SongListWidget } from './song-list-widget';
import { ServiceStructureTable } from './service-structure-table';
import { FmwScorecardWidget } from './fmw-scorecard-widget';
import { ArrowLeft } from 'lucide-react';
import { SegmentTrendChart } from './segment-trend-chart';


type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends';

type DashboardProps = {
  data: AnalyzedVideo[];
  activeView: AnalysisView;
  onBack: () => void;
};

export function Dashboard({ data, activeView, onBack }: DashboardProps) {
  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
        </div>
        <Button variant="outline" onClick={onBack}><ArrowLeft />Back to Selection</Button>
      </div>

      {data.length > 0 && (
        <div className="grid grid-cols-1 gap-8">
          {(activeView === 'all' || activeView === 'scorecard') && <FmwScorecardWidget data={data} />}
          {(activeView === 'all' || activeView === 'structure') && <ServiceStructureTable data={data} />}
          {(activeView === 'all' || activeView === 'deep-dive') && <ContentDeepDiveTable data={data} />}
          {(activeView === 'all' || activeView === 'trends') && (
            <SegmentTrendChart data={data} />
          )}
          {(activeView === 'all' || activeView === 'song-trends') && <SongListWidget data={data} />}
          {(activeView === 'all' || activeView === 'engagement') && <EngagementChart data={data} />}
        </div>
      )}
    </div>
  );
}
