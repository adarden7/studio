'use client';

import { useMemo } from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyzedVideo } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

type ChartDataPoint = {
  date: string;
  totalDuration: number;
} & {
  [segmentName: string]: number | string; // duration or leader
} & {
  [segmentName_variance: string]: number; // variance
};

const chartColors = [
    'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
    'hsl(var(--chart-4))', 'hsl(var(--chart-5))', 'hsl(var(--chart-1) / 0.7)',
    'hsl(var(--chart-2) / 0.7)', 'hsl(var(--chart-3) / 0.7)', 'hsl(var(--chart-4) / 0.7)',
    'hsl(var(--chart-5)) / 0.7)',
];

const VarianceBadge = ({ value }: { value: number }) => {
  const roundedValue = Math.round(value);
  const isPositive = roundedValue > 0;
  
  if (roundedValue === 0) return <span className="font-mono text-xs">0m</span>;

  return (
      <span
          className={cn(
              "font-mono text-xs",
              isPositive ? "text-destructive" : "text-green-500"
          )}
      >
          {isPositive ? '+' : ''}{roundedValue}m
      </span>
  );
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        const segments: { name: string; value: number; color: string, leader: string, variance: number }[] = [];
        const seenSegments = new Set();
        let totalDuration = 0;
        
        payload.forEach((p: any) => {
            if (p.dataKey && !p.dataKey.includes('_leader') && !p.dataKey.includes('_variance') && p.dataKey !== 'totalDuration' && !seenSegments.has(p.dataKey) && p.value > 0) {
                segments.push({
                    name: p.name,
                    value: p.value,
                    color: p.fill,
                    leader: p.payload[`${p.dataKey}_leader`],
                    variance: p.payload[`${p.dataKey}_variance`],
                });
                seenSegments.add(p.dataKey);
            }
            if (p.dataKey === 'totalDuration') {
              totalDuration = p.value;
            }
        });

        return (
        <div className="bg-background border rounded-lg p-3 shadow-lg min-w-[250px]">
            <div className="flex justify-between items-center mb-2">
              <p className="font-bold">{`Service of ${label}`}</p>
              <p className="text-sm font-bold">{Math.round(totalDuration)} min</p>
            </div>
            <div className="space-y-2">
                {segments.sort((a,b) => b.value - a.value).map((seg, index) => (
                    <div key={index} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                            <span style={{ backgroundColor: seg.color }} className="w-3 h-3 rounded-sm shrink-0"></span>
                            <div>
                                <p className="font-semibold">{seg.name}</p>
                                <p className="text-xs text-muted-foreground">{seg.leader}</p>
                            </div>
                        </div>
                        <div className="text-right">
                           <p>{Math.round(seg.value)} min</p>
                           <VarianceBadge value={seg.variance} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
        );
    }
    return null;
};

export function ServiceBreakdownChart({ channelName, data, allServicesData }: { channelName: string, data: AnalyzedVideo[], allServicesData: AnalyzedVideo[] }) {

  const { chartData, chartConfig, allSegmentNames } = useMemo(() => {
    const segmentAverages: { [key: string]: number } = {};
    const segmentCounts: { [key: string]: number } = {};
    
    allServicesData.forEach(video => {
      video.segments?.forEach(segment => {
        segmentAverages[segment.segmentName] = (segmentAverages[segment.segmentName] || 0) + segment.durationInMinutes;
        segmentCounts[segment.segmentName] = (segmentCounts[segment.segmentName] || 0) + 1;
      });
    });

    for (const name in segmentAverages) {
      segmentAverages[name] /= segmentCounts[name];
    }
    
    const allSegmentNames = Object.keys(segmentAverages).sort();

    const config: any = {
      totalDuration: {
        label: "Total Duration",
        color: "hsl(var(--foreground))",
      }
    };
    allSegmentNames.forEach((name, index) => {
        config[name] = {
            label: name,
            color: chartColors[index % chartColors.length],
        };
    });

    const chartData: ChartDataPoint[] = data.map(video => {
      const point: ChartDataPoint = {
        date: format(new Date(video.uploadDate), 'MMM d'),
        totalDuration: video.segments?.reduce((acc, s) => acc + s.durationInMinutes, 0) || 0,
      };

      allSegmentNames.forEach(name => {
          const segment = video.segments?.find(s => s.segmentName === name);
          if (segment) {
              point[name] = segment.durationInMinutes;
              point[`${name}_leader`] = segment.leader || 'N/A';
              point[`${name}_variance`] = segment.durationInMinutes - (segmentAverages[name] || 0);
          } else {
              point[name] = 0;
              point[`${name}_leader`] = '';
              point[`${name}_variance`] = 0;
          }
      })
      return point;
    });

    return { chartData, chartConfig: config, allSegmentNames };
  }, [data, allServicesData]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{channelName} - Service Structure Breakdown</CardTitle>
        <CardDescription>Weekly service composition with total duration line. Hover over bars for a detailed breakdown.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
          <ComposedChart data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                unit="m"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
            {allSegmentNames.map(name => (
                <Bar 
                    key={name} 
                    dataKey={name} 
                    stackId="a" 
                    fill={chartConfig[name].color}
                    name={name}
                    radius={[4, 4, 0, 0]}
                />
            ))}
            <Line 
                dataKey="totalDuration" 
                type="monotone" 
                stroke="var(--color-totalDuration)" 
                strokeWidth={2} 
                dot={{ r: 4, fill: "var(--color-totalDuration)"}}
                name="Total Duration"
            />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
