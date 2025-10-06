'use client';

import { useMemo } from 'react';
import type { AnalyzedVideo, ServiceSegment } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { Clock, Layers } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type ChartData = {
  name: string;
  [channelName: string]: number | string;
};

const chartConfig = {
  'Worship': { color: 'hsl(var(--chart-1))' },
  'Sermon': { color: 'hsl(var(--chart-2))' },
  'Announcements': { color: 'hsl(var(--chart-3))' },
  'Prayer': { color: 'hsl(var(--chart-4))' },
  'Other': { color: 'hsl(var(--chart-5))' },
};

function getSegmentColor(segmentName: string) {
    const lowerCaseName = segmentName.toLowerCase();
    if (lowerCaseName.includes('worship') || lowerCaseName.includes('music')) return 'hsl(var(--chart-1))';
    if (lowerCaseName.includes('sermon') || lowerCaseName.includes('message') || lowerCaseName.includes('teaching')) return 'hsl(var(--chart-2))';
    if (lowerCaseName.includes('announcements') || lowerCaseName.includes('connect')) return 'hsl(var(--chart-3))';
    if (lowerCaseName.includes('prayer')) return 'hsl(var(--chart-4))';
    return 'hsl(var(--muted-foreground))';
}


export function ServiceStructureWidget({ data, isCompareMode }: { data: AnalyzedVideo[], isCompareMode: boolean }) {

  const averageSegmentDurations = useMemo(() => {
    const allSegments: { [key: string]: number[] } = {};
    data.forEach(video => {
      if(video.segments) {
        video.segments.forEach(segment => {
          if (!allSegments[segment.segmentName]) {
            allSegments[segment.segmentName] = [];
          }
          allSegments[segment.segmentName].push(segment.durationInMinutes);
        });
      }
    });

    const averages: { [key: string]: number } = {};
    for (const segmentName in allSegments) {
      const durations = allSegments[segmentName];
      const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
      averages[segmentName] = parseFloat(avg.toFixed(1));
    }
    return averages;
  }, [data]);

  const channelSegmentChartData = useMemo(() => {
    if (!isCompareMode) return [];

    const channels: { [key: string]: { [key: string]: number[] } } = {};
    data.forEach(video => {
        if (!channels[video.channel.name]) {
            channels[video.channel.name] = {};
        }
        if (video.segments) {
            video.segments.forEach(segment => {
                if (!channels[video.channel.name][segment.segmentName]) {
                    channels[video.channel.name][segment.segmentName] = [];
                }
                channels[video.channel.name][segment.segmentName].push(segment.durationInMinutes);
            });
        }
    });

    const segmentNames = Object.keys(averageSegmentDurations);
    const chartData = segmentNames.map(name => {
        const entry: ChartData = { name };
        Object.keys(channels).forEach(channelName => {
            const avg = channels[channelName][name] 
                ? channels[channelName][name].reduce((a,b) => a+b, 0) / channels[channelName][name].length
                : 0;
            entry[channelName] = parseFloat(avg.toFixed(1));
        });
        return entry;
    });

    return chartData;

  }, [data, isCompareMode, averageSegmentDurations]);

  const uniqueChannels = [...new Set(data.map(v => v.channel.name))];
  const chartColors = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Service Structure Analysis</CardTitle>
        <CardDescription>A look at the typical segments within a service and their estimated duration.</CardDescription>
      </CardHeader>
      <CardContent>
        {isCompareMode ? (
             <ChartContainer config={{}} className="min-h-[400px] w-full">
                <BarChart data={channelSegmentChartData} layout="vertical" margin={{left: 100}}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                    <Legend />
                    {uniqueChannels.map((channelName, i) => (
                        <Bar key={channelName} dataKey={channelName} stackId="a" fill={chartColors[i % chartColors.length]} />
                    ))}
                </BarChart>
            </ChartContainer>
        ) : (
            data.length > 0 ? (
                <Accordion type="single" collapsible defaultValue={`item-${data[0].id}`} className="w-full">
                {data.map((video) => (
                    <AccordionItem value={`item-${video.id}`} key={video.id}>
                    <AccordionTrigger>
                        <div className="flex items-center gap-3 text-left">
                        <Image
                            src={video.channel.avatarUrl}
                            alt={`${video.channel.name} avatar`}
                            width={32}
                            height={32}
                            className="rounded-full"
                        />
                        <div>
                            <p className="font-semibold">{video.channel.name}</p>
                            <p className="text-sm text-muted-foreground">{video.title}</p>
                        </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent>
                        {video.segments && video.segments.length > 0 ? (
                            <div className="p-2">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Segment</TableHead>
                                    <TableHead className="text-right">Duration</TableHead>
                                    <TableHead className="text-right">vs. Average</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {video.segments.map(segment => {
                                      const average = averageSegmentDurations[segment.segmentName];
                                      const variance = average ? (segment.durationInMinutes - average) / average * 100 : 0;
                                      const varianceColor = variance > 10 ? 'text-destructive' : variance < -10 ? 'text-green-500' : 'text-muted-foreground';

                                      return (
                                        <TableRow key={segment.segmentName}>
                                          <TableCell>
                                            <div className="flex items-center gap-3">
                                              <Layers className="h-4 w-4" style={{ color: getSegmentColor(segment.segmentName) }}/>
                                              <span className="font-medium">{segment.segmentName}</span>
                                            </div>
                                          </TableCell>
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
                        ) : (
                            <p className="text-muted-foreground text-center p-4">No segment data available for this service. The video description might not contain timestamps.</p>
                        )}
                    </AccordionContent>
                    </AccordionItem>
                ))}
                </Accordion>
            ) : (
                <p className="text-muted-foreground text-center p-4">No services match the current filters.</p>
            )
        )}
      </CardContent>
    </Card>
  );
}
