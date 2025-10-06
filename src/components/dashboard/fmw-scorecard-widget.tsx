'use client';

import { useMemo } from 'react';
import type { AnalyzedVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

const NEW_SONG_CONSTRAINT = 5;

// Helper function to calculate Standard Deviation
function calculateSD(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length;
  return Math.sqrt(variance);
}

const metricsConfig = {
    M1: { name: "Thematic Coherence", description: "Percentage of services where musical selections demonstrably align with the documented sermon theme. Target: >90%." },
    M2: { name: "Segment Consistency", description: "Time/Length Variance for Core Worship & Sermon segments. High Standard Deviation (SD) indicates poor structural control. Target: SD < 10% of average duration." },
    M3: { name: "New Music Absorption", description: `Frequency Constraint: Number of unique 'new' songs introduced. Target: < ${NEW_SONG_CONSTRAINT} songs per audit period.` },
    M4: { name: "Worship Leadership Diversity", description: "Old/New Blend: Ratio of Traditional Hymns vs. Contemporary/Gospel songs. Target: Maintain a balanced ratio." },
    M5: { name: "Core Value Alignment", description: "Evaluates service elements against the church's defined Core Values. (Every Person Counts, Worship Is Serving, We Belong Together, Keep It Simple, Rest Is Refreshing)" },
    M6: { name: "Discipleship Focus (90/10)", description: "Counts spontaneous prayer/exhortation by the Praise Leader, indicating intentional kinetic energy transfer." },
};

export function FmwScorecardWidget({ data }: { data: AnalyzedVideo[] }) {

  const metrics = useMemo(() => {
    if (!data || data.length === 0) return null;

    // M1: Thematic Coherence
    const totalCoherenceScore = data.reduce((acc, video) => acc + (video.coherenceScore || 0), 0);
    const avgCoherence = data.length > 0 ? totalCoherenceScore / data.length : 0;
    const isCoherenceTargetMet = avgCoherence > 90;
    
    // M2: Segment Consistency
    const worshipDurations: number[] = [];
    const sermonDurations: number[] = [];
    data.forEach(video => {
      video.segments?.forEach(segment => {
        const name = segment.segmentName.toLowerCase();
        if (name.includes('worship') || name.includes('music')) {
          worshipDurations.push(segment.durationInMinutes);
        }
        if (name.includes('sermon') || name.includes('message')) {
          sermonDurations.push(segment.durationInMinutes);
        }
      });
    });
    const avgWorship = worshipDurations.reduce((a,b) => a+b, 0) / worshipDurations.length || 0;
    const sdWorship = calculateSD(worshipDurations);
    const isWorshipTargetMet = avgWorship > 0 && sdWorship < 0.1 * avgWorship;
    
    const avgSermon = sermonDurations.reduce((a,b) => a+b, 0) / sermonDurations.length || 0;
    const sdSermon = calculateSD(sermonDurations);
    const isSermonTargetMet = avgSermon > 0 && sdSermon < 0.1 * avgSermon;

    // M3: New Music Absorption
    const allSongs = data.flatMap(video => video.keySongHymnList);
    const uniqueSongs = [...new Set(allSongs)];
    const isNewSongTargetMet = uniqueSongs.length < NEW_SONG_CONSTRAINT;

    // M4: Worship Leadership Diversity
    const traditionalCount = data.filter(v => v.songStyleClassification === 'Traditional').length;
    const contemporaryCount = data.filter(v => v.songStyleClassification === 'Contemporary').length;
    const hybridCount = data.filter(v => v.songStyleClassification === 'Hybrid').length;
    const totalStyles = traditionalCount + contemporaryCount + hybridCount;
    const tradRatio = totalStyles > 0 ? Math.round((traditionalCount / totalStyles) * 100) : 0;
    const contempRatio = totalStyles > 0 ? Math.round((contemporaryCount / totalStyles) * 100) : 0;
    const hybridRatio = totalStyles > 0 ? Math.round((hybridCount / totalStyles) * 100) : 0;

    // M5: Core Value Alignment
    const alignmentScores = { 'Low': 1, 'Medium': 2, 'High': 3 };
    const totalAlignmentScore = data.reduce((acc, video) => acc + (alignmentScores[video.alignmentRating] || 1), 0);
    const avgAlignmentScore = data.length > 0 ? totalAlignmentScore / data.length : 0;
    const avgAlignment = avgAlignmentScore > 2.5 ? 'High' : avgAlignmentScore > 1.5 ? 'Medium' : 'Low';
    
    // M6 is qualitative and harder to quantify without more specific AI analysis. We'll show a placeholder.

    return {
      m1: { value: `${avgCoherence.toFixed(0)}%`, targetMet: isCoherenceTargetMet },
      m2_worship: { avg: avgWorship.toFixed(1), sd: sdWorship.toFixed(1), targetMet: isWorshipTargetMet },
      m2_sermon: { avg: avgSermon.toFixed(1), sd: sdSermon.toFixed(1), targetMet: isSermonTargetMet },
      m3: { value: uniqueSongs.length, targetMet: isNewSongTargetMet },
      m4: { value: `${tradRatio}% Trad / ${contempRatio}% Contemp / ${hybridRatio}% Hyb` },
      m5: { value: avgAlignment },
      m6: { value: 'N/A' },
    };
  }, [data]);
  
  const StatusIndicator = ({ targetMet }: { targetMet: boolean | undefined }) => {
    if (targetMet === undefined) return <span className="text-muted-foreground">-</span>;
    return targetMet ? 
      <span className="text-green-500 font-bold">MET</span> : 
      <span className="text-destructive font-bold">MISS</span>;
  }

  const MetricRow = ({ metricId, children, targetMet }: { metricId: keyof typeof metricsConfig, children: React.ReactNode, targetMet?: boolean }) => (
    <TableRow>
        <TableCell className="font-medium">
            <div className="flex items-center gap-2">
                <span>{metricsConfig[metricId].name}</span>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger><Info size={14} className="text-muted-foreground" /></TooltipTrigger>
                        <TooltipContent><p className="max-w-xs">{metricsConfig[metricId].description}</p></TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </TableCell>
        <TableCell>{children}</TableCell>
        <TableCell className="text-center"><StatusIndicator targetMet={targetMet} /></TableCell>
    </TableRow>
  )

  if (!metrics) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>FMW Principles Scorecard</CardTitle>
                <CardDescription>No data available for the current filters.</CardDescription>
            </CardHeader>
        </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>FMW Principles Scorecard</CardTitle>
        <CardDescription>An analysis of services against key FMW principles.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-1/3">FMW Principle</TableHead>
                        <TableHead>Measurement</TableHead>
                        <TableHead className="text-center w-[100px]">Target</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                   <MetricRow metricId="M1" targetMet={metrics.m1.targetMet}>
                        Score: {metrics.m1.value}
                    </MetricRow>
                    <MetricRow metricId="M2" targetMet={metrics.m2_worship.targetMet && metrics.m2_sermon.targetMet}>
                        <div className="space-y-1">
                            <p>Worship: {metrics.m2_worship.avg}m (SD: {metrics.m2_worship.sd}m)</p>
                            <p>Sermon: {metrics.m2_sermon.avg}m (SD: {metrics.m2_sermon.sd}m)</p>
                        </div>
                    </MetricRow>
                    <MetricRow metricId="M3" targetMet={metrics.m3.targetMet}>
                        {metrics.m3.value} unique songs introduced
                    </MetricRow>
                     <MetricRow metricId="M4">
                        {metrics.m4.value}
                    </MetricRow>
                    <MetricRow metricId="M5">
                        Average Alignment: <span className="font-semibold">{metrics.m5.value}</span>
                    </MetricRow>
                     <MetricRow metricId="M6">
                        {metrics.m6.value}
                    </MetricRow>
                </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>
  );
}
