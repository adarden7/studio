'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyzedVideo } from '@/lib/types';
import { useMemo } from 'react';

type ChartProps = {
  data: AnalyzedVideo[];
};

const chartConfig = {
  viewCount: {
    label: 'Views',
    color: 'hsl(var(--chart-1))',
  },
  commentCount: {
    label: 'Comments',
    color: 'hsl(var(--chart-2))',
  },
};

export function EngagementChart({ data }: ChartProps) {
  const chartData = useMemo(() => {
    const groupedData = data.reduce((acc, video) => {
      if (!acc[video.thematicConsistency]) {
        acc[video.thematicConsistency] = { theme: video.thematicConsistency, viewCount: 0, commentCount: 0 };
      }
      acc[video.thematicConsistency].viewCount += video.viewCount;
      acc[video.thematicConsistency].commentCount += video.commentCount;
      return acc;
    }, {} as Record<string, { theme: string; viewCount: number; commentCount: number }>);

    return Object.values(groupedData).sort((a,b) => b.viewCount - a.viewCount);
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Engagement vs. Theme</CardTitle>
        <CardDescription>Total views and comments for the last 10 videos, grouped by theme.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[400px] w-full">
          <BarChart 
            data={chartData} 
            layout="vertical"
            margin={{ left: 20, right: 20 }}
            accessibilityLayer
          >
            <CartesianGrid horizontal={false} />
            <YAxis 
              dataKey="theme" 
              type="category" 
              tickLine={false} 
              axisLine={false} 
              tickMargin={10}
              className="text-xs"
            />
            <XAxis type="number" hide />
            <Tooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Legend />
            <Bar 
              dataKey="viewCount" 
              stackId="a" 
              fill="var(--color-viewCount)" 
              radius={[0, 4, 4, 0]} 
            />
            <Bar 
              dataKey="commentCount" 
              stackId="a" 
              fill="var(--color-commentCount)" 
              radius={[4, 4, 4, 4]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
