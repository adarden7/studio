'use client';

import { useState, useMemo, type ReactNode } from 'react';
import type { AnalyzedVideo, ServiceSegment } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowUpDown } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';

type SortableKey = 'date' | 'channel.name' | 'segmentName' | 'leader' | 'thematicConsistency' | 'durationInMinutes';

type FlattenedSegment = ServiceSegment & {
    videoId: string;
    videoTitle: string;
    thematicConsistency: string;
    date: string;
    channel: {
        id: string;
        name: string;
        avatarUrl: string;
    };
};

export function ServiceStructureTable({ data }: { data: AnalyzedVideo[] }) {
  const [sortConfig, setSortConfig] = useState<{ key: SortableKey; direction: 'asc' | 'desc' } | null>({ key: 'date', direction: 'desc' });

  const { flattenedData, averageSegmentDurations } = useMemo(() => {
    const allSegments: { [key: string]: number[] } = {};
    const flatList: FlattenedSegment[] = [];

    data.forEach(video => {
      if(video.segments) {
        video.segments.forEach(segment => {
          // Aggregate for average calculation
          if (!allSegments[segment.segmentName]) {
            allSegments[segment.segmentName] = [];
          }
          allSegments[segment.segmentName].push(segment.durationInMinutes);

          // Add to flattened list for table display
          flatList.push({
            ...segment,
            videoId: video.id,
            videoTitle: video.title,
            thematicConsistency: video.thematicConsistency,
            date: video.uploadDate,
            channel: video.channel,
          });
        });
      }
    });

    const averages: { [key: string]: number } = {};
    for (const segmentName in allSegments) {
      const durations = allSegments[segmentName];
      const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
      averages[segmentName] = parseFloat(avg.toFixed(1));
    }

    return { flattenedData: flatList, averageSegmentDurations: averages };
  }, [data]);

  const sortedData = useMemo(() => {
    let sortableItems = [...flattenedData];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const key = sortConfig.key;
        let aValue, bValue;

        if (key === 'channel.name') {
            aValue = a.channel.name;
            bValue = b.channel.name;
        } else {
            aValue = a[key as keyof FlattenedSegment];
            bValue = b[key as keyof FlattenedSegment];
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [flattenedData, sortConfig]);

  const requestSort = (key: SortableKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const SortableHeader = ({ sortKey, children, className }: { sortKey: SortableKey, children: ReactNode, className?: string }) => (
    <TableHead className={className}>
      <Button variant="ghost" onClick={() => requestSort(sortKey)} className="-ml-4">
        {children}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    </TableHead>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Service Structure Deep Dive</CardTitle>
        <CardDescription>An aggregated view of all service segments from the selected services. Click headers to sort.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHeader sortKey="date">Date</SortableHeader>
                <SortableHeader sortKey="channel.name">Channel</SortableHeader>
                <SortableHeader sortKey="segmentName">Segment</SortableHeader>
                <SortableHeader sortKey="leader">Leader</SortableHeader>
                <SortableHeader sortKey="thematicConsistency">Theme</SortableHeader>
                <SortableHeader sortKey="durationInMinutes" className="text-right">Duration</SortableHeader>
                <TableHead className="text-right">vs. Average</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.map((segment, index) => {
                const average = averageSegmentDurations[segment.segmentName];
                const variance = average ? (segment.durationInMinutes - average) / average * 100 : 0;
                const varianceColor = variance > 15 ? 'text-destructive' : variance < -15 ? 'text-green-500' : 'text-muted-foreground';

                return (
                    <TableRow key={`${segment.videoId}-${segment.segmentName}-${index}`}>
                    <TableCell>{format(new Date(segment.date), 'MM/dd/yyyy')}</TableCell>
                    <TableCell>
                        <div className="flex items-center gap-2">
                        <Image src={segment.channel.avatarUrl} alt={segment.channel.name} width={24} height={24} className="rounded-full" />
                        <span className="font-medium">{segment.channel.name}</span>
                        </div>
                    </TableCell>
                    <TableCell>{segment.segmentName}</TableCell>
                    <TableCell>{segment.leader}</TableCell>
                    <TableCell>{segment.thematicConsistency}</TableCell>
                    <TableCell className="text-right">
                        <Badge variant="outline">{segment.durationInMinutes} min</Badge>
                    </TableCell>
                    <TableCell className={`text-right text-xs font-mono ${varianceColor}`}>
                        {average ? `${variance > 0 ? '+' : ''}${variance.toFixed(0)}%` : 'N/A'}
                    </TableCell>
                    </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
