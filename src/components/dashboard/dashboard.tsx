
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
import { PersistedDataViewer } from './persisted-data-viewer';
import { RawSegmentDataViewer } from './raw-segment-data-viewer';


type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends' | 'raw-data' | 'raw-segment-data';

type DashboardProps = {
  data: AnalyzedVideo[];
  activeView: AnalysisView;
  setActiveView: (view: AnalysisView) => void;
  onBack: () => void;
};

export function Dashboard({ data, activeView, onBack, setActiveView }: DashboardProps) {

  const renderActiveView = () => {
    switch (activeView) {
      case 'all':
        return (
          <>
            <FmwScorecardWidget data={data} />
            <ServiceStructureTable data={data} />
            <ContentDeepDiveTable data={data} />
            <SegmentTrendChart data={data} />
            <SongListWidget data={data} />
            <EngagementChart data={data} />
            <PersistedDataViewer />
            <RawSegmentDataViewer data={data} />
          </>
        );
      case 'scorecard':
        return <FmwScorecardWidget data={data} />;
      case 'structure':
        return <ServiceStructureTable data={data} />;
      case 'deep-dive':
        return <ContentDeepDiveTable data={data} />;
      case 'trends':
        return <SegmentTrendChart data={data} />;
      case 'song-trends':
        return <SongListWidget data={data} />;
      case 'engagement':
        return <EngagementChart data={data} />;
      case 'raw-data':
        return <PersistedDataViewer />;
      case 'raw-segment-data':
        return <RawSegmentDataViewer data={data} />;
      default:
        return null;
    }
  }


  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <div className="flex-1">
              <h2 className="text-3xl font-bold tracking-tight">Analysis Dashboard</h2>
              <p className="text-sm text-muted-foreground">Displaying analysis for {data.length} services.</p>
            </div>
        </div>
        <Button variant="outline" onClick={onBack}><ArrowLeft />Back to Selection</Button>
      </div>

      {data.length > 0 ? (
        <div className="grid grid-cols-1 gap-8">
          {renderActiveView()}
        </div>
      ) : (
        <p>No data to display.</p>
      )}
    </div>
  );
}
