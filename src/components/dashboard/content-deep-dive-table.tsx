
'use client';

import { useMemo } from 'react';
import type { AnalyzedVideo } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { format, startOfWeek, parse } from 'date-fns';
import Image from 'next/image';

type PivotedData = {
  channels: {
    id: string;
    name: string;
    avatarUrl: string;
  }[];
  weeks: string[];
  services: {
    [channelId: string]: {
      [weekKey: string]: AnalyzedVideo | undefined;
    };
  };
};

export function ContentDeepDiveTable({ data }: { data: AnalyzedVideo[] }) {
  const pivotedData = useMemo(() => {
    if (!data || data.length === 0) {
      return null;
    }

    const weeklyData: PivotedData = {
      channels: [],
      weeks: [],
      services: {},
    };

    const channelMap = new Map<string, { id: string; name: string; avatarUrl: string }>();
    const weekSet = new Set<string>();

    data.forEach(video => {
      if (!channelMap.has(video.channel.id)) {
        channelMap.set(video.channel.id, video.channel);
        weeklyData.services[video.channel.id] = {};
      }

      weekSet.add(video.weekKey);

      weeklyData.services[video.channel.id][video.weekKey] = video;
    });

    weeklyData.channels = Array.from(channelMap.values()).sort((a,b) => a.name.localeCompare(b.name));
    weeklyData.weeks = Array.from(weekSet).sort().reverse(); // Show most recent weeks first

    return weeklyData;
  }, [data]);

  if (!pivotedData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Content Deep Dive</CardTitle>
          <CardDescription>No data to display.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { channels, weeks, services } = pivotedData;

  const getWeekLabel = (weekKey: string) => {
    try {
        const [year, weekNum] = weekKey.split('-W');
        // The `parse` function needs a weekday. '1' corresponds to Monday.
        const date = parse(`${year}-W${weekNum}-1`, 'yyyy-Www-i', new Date());
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        return `Week of ${format(weekStart, 'MMM do')}`;
    } catch(e) {
        console.error("Error parsing week key:", weekKey, e);
        return weekKey; // Fallback
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Content Deep Dive</CardTitle>
        <CardDescription>Side-by-side comparison of services across channels for each week.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 bg-card z-10 w-[200px]">Channel</TableHead>
                {weeks.map(weekKey => (
                  <TableHead key={weekKey} className="text-center min-w-[250px]">
                    {getWeekLabel(weekKey)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {channels.map((channel) => (
                <TableRow key={channel.id}>
                  <TableCell className="sticky left-0 bg-card z-10 font-medium">
                    <div className="flex items-center gap-3">
                        <Image
                            src={channel.avatarUrl}
                            alt={`${channel.name} avatar`}
                            width={32}
                            height={32}
                            className="rounded-full"
                        />
                        <span>{channel.name}</span>
                    </div>
                  </TableCell>
                  {weeks.map(weekKey => {
                    const service = services[channel.id]?.[weekKey];
                    return (
                      <TableCell key={`${channel.id}-${weekKey}`}>
                        {service ? (
                          <div className="space-y-1 text-xs">
                            <p><span className="text-muted-foreground">Theme:</span> {service.thematicConsistency}</p>
                            <p><span className="text-muted-foreground">Songs:</span> {service.estimatedNumberOfSongs}</p>
                             {service.segments && service.segments.length > 0 && (
                                <div className="pt-1">
                                    <p className="text-muted-foreground">Structure:</p>
                                    <ul className="list-disc pl-4">
                                        {service.segments.map((segment, index) => (
                                            <li key={index}>
                                                {segment.segmentName}: {segment.durationInMinutes}m
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground text-center">No service</p>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
