
'use client';

import { useMemo, useState } from 'react';
import { ComposedChart, Bar, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyzedVideo } from '@/lib/types';
import { format, startOfWeek, parse } from 'date-fns';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

type WeeklySegmentData = {
  week: string;
  weekLabel: string;
  totalDuration: number;
  [key: string]: number | string; // segmentName: average duration
};

export function SegmentTrendChart({ data }: { data: AnalyzedVideo[] }) {
  const allSegmentNames = useMemo(() => {
    const names = new Set<string>();
    data.forEach(video => {
      video.segments?.forEach(segment => names.add(segment.segmentName));
    });
    return Array.from(names).sort();
  }, [data]);

  const [selectedSegments, setSelectedSegments] = useState<string[]>(() => 
    allSegmentNames.filter(name => name.toLowerCase().includes('sermon') || name.toLowerCase().includes('worship'))
  );

  const chartData = useMemo(() => {
    const weeklyTotals: { [weekKey: string]: { [segmentName: string]: { total: number; count: number } } } = {};
    const weeklyTotalDurations: { [weekKey: string]: { total: number; count: number } } = {};
    const weekLabels: { [weekKey: string]: string } = {};

    data.forEach(video => {
        const weekKey = video.weekKey;

        if (!weekLabels[weekKey]) {
            try {
                const [year, weekNum] = weekKey.split('-W');
                const date = parse(`${year}-W${weekNum}-1`, 'yyyy-Www-i', new Date());
                const weekStart = startOfWeek(date, { weekStartsOn: 1 });
                weekLabels[weekKey] = format(weekStart, 'MMM d');
            } catch(e) {
                console.error("Error parsing week key:", weekKey, e);
                weekLabels[weekKey] = weekKey;
            }
        }
      
        if (!weeklyTotals[weekKey]) weeklyTotals[weekKey] = {};
        if (!weeklyTotalDurations[weekKey]) weeklyTotalDurations[weekKey] = { total: 0, count: 0 };
        
        const videoTotalDuration = video.segments?.reduce((acc, seg) => acc + seg.durationInMinutes, 0) || 0;
        weeklyTotalDurations[weekKey].total += videoTotalDuration;
        weeklyTotalDurations[weekKey].count += 1;

        video.segments?.forEach(segment => {
            if (!weeklyTotals[weekKey][segment.segmentName]) {
            weeklyTotals[weekKey][segment.segmentName] = { total: 0, count: 0 };
            }
            weeklyTotals[weekKey][segment.segmentName].total += segment.durationInMinutes;
            weeklyTotals[weekKey][segment.segmentName].count += 1;
        });
    });
    
    const sortedWeeks = Object.keys(weekLabels).sort();
    
    const result: WeeklySegmentData[] = sortedWeeks.map(weekKey => {
      const weeklyAverages: WeeklySegmentData = {
        week: weekKey,
        weekLabel: weekLabels[weekKey],
        totalDuration: weeklyTotalDurations[weekKey]?.count > 0 ? weeklyTotalDurations[weekKey].total / weeklyTotalDurations[weekKey].count : 0,
      };
      for (const segmentName of allSegmentNames) {
        if (weeklyTotals[weekKey]?.[segmentName]) {
          weeklyAverages[segmentName] = weeklyTotals[weekKey][segmentName].total / weeklyTotals[weekKey][segmentName].count;
        } else {
            weeklyAverages[segmentName] = 0;
        }
      }
      return weeklyAverages;
    });

    return result;
  }, [data, allSegmentNames]);

  const handleSegmentToggle = (segmentName: string) => {
    setSelectedSegments(prev =>
      prev.includes(segmentName)
        ? prev.filter(s => s !== segmentName)
        : [...prev, segmentName]
    );
  };
  
  const chartColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
    'hsl(var(--chart-1) / 0.5)',
    'hsl(var(--chart-2) / 0.5)',
    'hsl(var(--chart-3) / 0.5)',
    'hsl(var(--chart-4) / 0.5)',
    'hsl(var(--chart-5) / 0.5)',
  ];

  const chartConfig = useMemo(() => {
    const config: any = {
      totalDuration: {
        label: 'Total Time',
        color: 'hsl(var(--foreground))',
      },
    };
    allSegmentNames.forEach((name, index) => {
        config[name] = {
            label: name,
            color: chartColors[index % chartColors.length],
        };
    });
    return config;
  }, [allSegmentNames]);


  return (
    <Card>
      <CardHeader>
        <CardTitle>Segment Duration Analysis</CardTitle>
        <CardDescription>
          Average duration (in minutes) of service segments over time. Select segments below to compare.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {allSegmentNames.map(name => (
                <div key={name} className="flex items-center space-x-2">
                    <Checkbox
                        id={`segment-toggle-${name}`}
                        checked={selectedSegments.includes(name)}
                        onCheckedChange={() => handleSegmentToggle(name)}
                        style={{'--theme-primary': chartConfig[name]?.color} as React.CSSProperties}
                        className="data-[state=checked]:bg-[var(--theme-primary)] data-[state=checked]:text-white data-[state=checked]:border-[var(--theme-primary)]"
                    />
                    <Label htmlFor={`segment-toggle-${name}`} className="text-sm font-normal">
                        {name}
                    </Label>
                </div>
            ))}
        </div>
        <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
          <ComposedChart
            data={chartData}
            margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
            accessibilityLayer
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="weekLabel"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              unit="m"
            />
            <Tooltip content={<ChartTooltipContent indicator="dot" />} />
            <Legend />
            {selectedSegments.map((name) => (
                <Bar
                    key={name}
                    dataKey={name}
                    stackId="a"
                    fill={chartConfig[name]?.color}
                    radius={[4, 4, 0, 0]}
                />
            ))}
            <Line
                dataKey="totalDuration"
                type="monotone"
                stroke="var(--color-totalDuration)"
                strokeWidth={2}
                dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
