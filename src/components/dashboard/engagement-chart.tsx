'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyzedVideo } from '@/lib/types';
import { useMemo } from 'react';

type ChartProps = {
  data: AnalyzedVideo[];
  isCompareMode: boolean;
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

export function EngagementChart({ data, isCompareMode }: ChartProps) {
  const chartData = useMemo(() => {
    const groupedData = data.reduce((acc, video) => {
      const key = isCompareMode ? video.channel.name : video.thematicConsistency;
      if (!acc[key]) {
        acc[key] = { group: key, viewCount: 0, commentCount: 0 };
      }
      acc[key].viewCount += video.viewCount;
      acc[key].commentCount += video.commentCount;
      return acc;
    }, {} as Record<string, { group: string; viewCount: number; commentCount: number }>);

    return Object.values(groupedData).sort((a,b) => b.viewCount - a.viewCount);
  }, [data, isCompareMode]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Engagement vs. {isCompareMode ? 'Channel' : 'Theme'}</CardTitle>
        <CardDescription>
          {isCompareMode 
            ? "Total views and comments for the last 10 videos, grouped by channel."
            : "Total views and comments for the selected services, grouped by theme."
          }
        </CardDescription>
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
              dataKey="group" 
              type="category" 
              tickLine={false} 
              axisLine={false} 
              tickMargin={10}
              className="text-xs"
              width={100}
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
              radius={isCompareMode ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
