'use client';

import { useMemo } from 'react';
import type { AnalyzedVideo, ServiceSegment } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Image from 'next/image';
import { format, getWeek, startOfWeek } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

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

type WeeklyData = {
    [weekKey: string]: {
        weekLabel: string;
        segments: FlattenedSegment[];
    };
};

type SegmentAverages = {
    [segmentName: string]: number;
}

export function ServiceStructureTable({ data }: { data: AnalyzedVideo[] }) {
    
  const { weeklyData, segmentAverages } = useMemo(() => {
    const groupedData: WeeklyData = {};
    const segmentTotals: { [key: string]: { total: number, count: number } } = {};

    data.forEach(video => {
        const date = new Date(video.uploadDate);
        const weekNumber = getWeek(date, { weekStartsOn: 1 });
        const year = date.getFullYear();
        const weekKey = `${year}-W${weekNumber.toString().padStart(2, '0')}`;

        if (!groupedData[weekKey]) {
            const weekStart = startOfWeek(date, { weekStartsOn: 1 });
            groupedData[weekKey] = {
                weekLabel: `Week of ${format(weekStart, 'MMMM do, yyyy')}`,
                segments: [],
            };
        }

        if (video.segments) {
            video.segments.forEach(segment => {
                groupedData[weekKey].segments.push({
                    ...segment,
                    videoId: video.id,
                    videoTitle: video.title,
                    thematicConsistency: video.thematicConsistency,
                    date: video.uploadDate,
                    channel: video.channel,
                });

                // For calculating averages
                if (!segmentTotals[segment.segmentName]) {
                    segmentTotals[segment.segmentName] = { total: 0, count: 0 };
                }
                segmentTotals[segment.segmentName].total += segment.durationInMinutes;
                segmentTotals[segment.segmentName].count += 1;
            });
        }
    });
    
    const averages: SegmentAverages = {};
    for (const name in segmentTotals) {
        averages[name] = segmentTotals[name].total / segmentTotals[name].count;
    }

    // Sort segments within each week by date
    for (const weekKey in groupedData) {
        groupedData[weekKey].segments.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    return { weeklyData: groupedData, segmentAverages: averages };
  }, [data]);
  
  const sortedWeeks = Object.keys(weeklyData).sort().reverse();
  
  const VarianceBadge = ({ value }: { value: number }) => {
    const roundedValue = Math.round(value);
    const isPositive = roundedValue > 0;
    const isNegative = roundedValue < 0;
    
    if (roundedValue === 0) {
        return <Badge variant="outline" className="font-mono"> 0m</Badge>
    }

    return (
        <Badge
            variant="outline"
            className={cn(
                "font-mono",
                isPositive && "border-destructive/50 text-destructive",
                isNegative && "border-green-500/50 text-green-500"
            )}
        >
            {isPositive ? '+' : ''}{roundedValue}m
        </Badge>
    );
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Service Structure Deep Dive</CardTitle>
        <CardDescription>A weekly breakdown of all service segments from the selected services.</CardDescription>
      </CardHeader>
      <CardContent>
        {sortedWeeks.length > 0 ? (
           <Accordion type="single" collapsible className="w-full" defaultValue={sortedWeeks[0]}>
                {sortedWeeks.map(weekKey => (
                    <AccordionItem value={weekKey} key={weekKey}>
                        <AccordionTrigger className="font-semibold text-lg">{weeklyData[weekKey].weekLabel}</AccordionTrigger>
                        <AccordionContent>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Channel</TableHead>
                                            <TableHead>Segment</TableHead>
                                            <TableHead>Leader</TableHead>
                                            <TableHead>Theme</TableHead>
                                            <TableHead className="text-right">Duration</TableHead>
                                            <TableHead className="text-right">Var. vs Avg</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {weeklyData[weekKey].segments.map((segment, index) => {
                                            const avg = segmentAverages[segment.segmentName] || 0;
                                            const variation = segment.durationInMinutes - avg;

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
                                                    <TableCell className="text-right">
                                                        <VarianceBadge value={variation} />
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                ))}
           </Accordion>
        ) : (
            <p className="text-muted-foreground">No segment data available for the selected filters.</p>
        )}
      </CardContent>
    </Card>
  );
}
