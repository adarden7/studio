'use client';

import { useMemo } from 'react';
import type { AnalyzedVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { getWeek, startOfWeek, format } from 'date-fns';
import Image from 'next/image';
import { Music2 } from 'lucide-react';

type WeeklySongs = {
  [week: string]: {
    weekLabel: string;
    services: {
      channelName: string;
      channelAvatar: string;
      videoTitle: string;
      songs: string[];
    }[];
  };
};

export function SongListWidget({ data }: { data: AnalyzedVideo[] }) {
  const weeklySongs = useMemo(() => {
    return data.reduce((acc, video) => {
      const date = new Date(video.uploadDate);
      const weekNumber = getWeek(date, { weekStartsOn: 1 });
      const year = date.getFullYear();
      const weekKey = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
      
      if (!acc[weekKey]) {
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        acc[weekKey] = {
          weekLabel: `Week of ${format(weekStart, 'MMMM do, yyyy')}`,
          services: [],
        };
      }
      
      acc[weekKey].services.push({
        channelName: video.channel.name,
        channelAvatar: video.channel.avatarUrl,
        videoTitle: video.title,
        songs: video.keySongHymnList,
      });

      return acc;
    }, {} as WeeklySongs);
  }, [data]);
  
  const sortedWeeks = Object.keys(weeklySongs).sort().reverse();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Song Lists</CardTitle>
        <CardDescription>A breakdown of songs used in services each week.</CardDescription>
      </CardHeader>
      <CardContent>
        {sortedWeeks.length > 0 ? (
          <Accordion type="single" collapsible className="w-full">
            {sortedWeeks.map(weekKey => (
              <AccordionItem value={weekKey} key={weekKey}>
                <AccordionTrigger className="font-semibold text-lg">{weeklySongs[weekKey].weekLabel}</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {weeklySongs[weekKey].services.map((service, index) => (
                      <div key={index} className="p-4 rounded-lg border">
                        <div className="flex items-center gap-3 mb-3">
                          <Image
                            src={service.channelAvatar}
                            alt={`${service.channelName} avatar`}
                            width={32}
                            height={32}
                            className="rounded-full"
                          />
                          <div>
                            <p className="font-semibold">{service.channelName}</p>
                            <p className="text-sm text-muted-foreground">{service.videoTitle}</p>
                          </div>
                        </div>
                        <ul className="space-y-2">
                          {service.songs.map((song, songIndex) => (
                            <li key={songIndex} className="flex items-center gap-2 text-sm">
                              <Music2 className="h-4 w-4 text-primary" />
                              <span>{song}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="text-muted-foreground">No song data available for the selected filters.</p>
        )}
      </CardContent>
    </Card>
  );
}
