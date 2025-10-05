'use client';

import { Bar, BarChart, Pie, PieChart, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyzedVideo } from '@/lib/types';
import { useMemo } from 'react';

type ChartProps = {
  data: AnalyzedVideo[];
  primaryChannelId: string;
  isCompareMode: boolean;
};

const barChartConfig = {
  avgSongs: {
    label: 'Avg. Songs',
    color: 'hsl(var(--primary))',
  },
};

const pieChartConfig = {
  Traditional: { label: 'Traditional', color: 'hsl(var(--chart-1))' },
  Contemporary: { label: 'Contemporary', color: 'hsl(var(--chart-2))' },
  Hybrid: { label: 'Hybrid', color: 'hsl(var(--chart-3))' },
};

export function ServiceCompositionCharts({ data, primaryChannelId, isCompareMode }: ChartProps) {
  const barChartData = useMemo(() => {
    const channels = [...new Set(data.map(item => item.channel.name))];
    return channels.map(channelName => {
      const channelVideos = data.filter(item => item.channel.name === channelName);
      const totalSongs = channelVideos.reduce((acc, video) => acc + video.estimatedNumberOfSongs, 0);
      const avgSongs = channelVideos.length > 0 ? totalSongs / channelVideos.length : 0;
      return {
        channel: channelName,
        avgSongs: parseFloat(avgSongs.toFixed(2)),
      };
    });
  }, [data]);

  const pieChartData = useMemo(() => {
    const channelVideos = data.filter(item => isCompareMode || item.channel.id === primaryChannelId);
    if (channelVideos.length === 0) return [];
    
    const styleCounts = channelVideos.reduce((acc, video) => {
      acc[video.songStyleClassification] = (acc[video.songStyleClassification] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(styleCounts).map(([name, value]) => ({ name, value, fill: pieChartConfig[name as keyof typeof pieChartConfig]?.color }));
  }, [data, primaryChannelId, isCompareMode]);
  
  const primaryChannelName = data.find(v => v.channel.id === primaryChannelId)?.channel.name;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Service Composition Comparison</CardTitle>
        <CardDescription>A look at musical elements across the monitored channels.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          
          <div className="flex flex-col">
            <h3 className="mb-4 text-center font-semibold">Average Estimated Songs Per Service</h3>
            <div className="flex-grow">
              <ChartContainer config={barChartConfig} className="min-h-[250px] w-full">
                <BarChart data={barChartData} accessibilityLayer>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="channel" tickLine={false} tickMargin={10} axisLine={false} />
                  <YAxis />
                  <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                  <Bar dataKey="avgSongs" fill="var(--color-avgSongs)" radius={4} />
                </BarChart>
              </ChartContainer>
            </div>
          </div>

          <div className="flex flex-col">
             <h3 className="mb-4 text-center font-semibold">
              {isCompareMode ? 'Overall Song Style Distribution' : `Song Style Distribution ${primaryChannelName ? `(${primaryChannelName})` : ''}`}
            </h3>
            {pieChartData.length > 0 ? (
              <div className="flex-grow">
                <ChartContainer config={pieChartConfig} className="min-h-[250px] w-full">
                  <PieChart accessibilityLayer>
                    <Tooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                    <Pie data={pieChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                       {pieChartData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartLegend content={<ChartLegendContent nameKey="name" />} />
                  </PieChart>
                </ChartContainer>
              </div>
            ) : (
              <div className="flex-grow flex items-center justify-center text-muted-foreground">
                No data available for the primary channel.
              </div>
            )}
          </div>

        </div>
      </CardContent>
    </Card>
  );
}
