

'use client';

import { useMemo, useState, useEffect } from 'react';
import type { AnalyzedVideo, Song, User, ServiceAssignment, WorshipSetSettings } from '@/lib/types';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { getWeek, startOfWeek, format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, LabelList } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Music, CheckCircle2, Percent, Users, GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';

type WeeklySongs = {
  [week: string]: {
    weekLabel: string;
    services: {
      videoId: string;
      videoTitle: string;
      thematicConsistency: string;
      coherenceScore: number;
      songStyleClassification: 'Traditional' | 'Contemporary' | 'Hybrid';
      songs: Song[];
      channel: {
        id: string;
        name: string;
        avatarUrl: string;
      }
    }[];
  };
};

const AVAILABLE_TEAMS = [
    { value: 'praise_team_1', label: 'Praise Team 1' },
    { value: 'praise_team_2', label: 'Praise Team 2' },
    { value: 'youth_band', label: 'Youth Band' },
    { value: 'choir', label: 'Choir' },
];

const INITIAL_WORSHIP_SETTINGS: WorshipSetSettings = {
    newSongsPerWeek: 1,
    newSongsPerMonth: 2,
    newSongsPerQuarter: 5,
    newSongsPerYear: 20,
    genreDiversity: {
        contemporary: 70,
        gospel: 20,
        hymn: 10,
    }
}

const intensityChartConfig = {
  bpm: {
    label: 'BPM',
    color: 'hsl(var(--chart-1))',
  },
};

const genreChartConfig = {
  Contemporary: { label: 'Contemporary', color: 'hsl(var(--chart-1))' },
  Gospel: { label: 'Gospel', color: 'hsl(var(--chart-2))' },
  Hymn: { label: 'Hymn', color: 'hsl(var(--chart-3))' },
};


const NEW_SONG_THRESHOLD = 1; // Number of times a song must appear in the last 90 days to be "known"

export function SongListWidget({ data }: { data: AnalyzedVideo[] }) {
  const [users] = useLocalStorage<User[]>('fmw-users', []);
  const [assignments, setAssignments] = useLocalStorage<Record<string, ServiceAssignment>>('service-assignments', {});
  const [worshipSettings] = useLocalStorage<WorshipSetSettings>('fmw-worship-settings', INITIAL_WORSHIP_SETTINGS);
  
  const praiseLeaders = useMemo(() => 
    users.filter(u => u.roles.includes('praise-leader'))
  , [users]);

  const handleAssignmentChange = (videoId: string, type: 'praiseLeaderId' | 'praiseTeam', value: string) => {
    setAssignments(prev => ({
        ...prev,
        [videoId]: {
            ...prev[videoId],
            [type]: value,
        }
    }));
  };

  const songFrequency = useMemo(() => {
    const counts = new Map<string, number>();
    data.forEach(video => {
        video.keySongHymnList.forEach(song => {
            counts.set(song.title, (counts.get(song.title) || 0) + 1);
        });
    });
    return counts;
  }, [data]);
  
  const cumulativeNewSongsCount = useMemo(() => {
    const newSongTitles = new Set<string>();
    data.forEach(video => {
        video.keySongHymnList.forEach(song => {
            if ((songFrequency.get(song.title) || 0) <= NEW_SONG_THRESHOLD) {
                newSongTitles.add(song.title);
            }
        });
    });
    return newSongTitles.size;
  }, [data, songFrequency]);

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
        videoId: video.id,
        videoTitle: video.title,
        thematicConsistency: video.thematicConsistency,
        coherenceScore: video.coherenceScore,
        songStyleClassification: video.songStyleClassification,
        songs: video.keySongHymnList,
        channel: video.channel,
      });
      // Sort services within the week by date
      acc[weekKey].services.sort((a,b) => data.find(v => v.id === b.videoId)!.uploadDate.localeCompare(data.find(v => v.id === a.videoId)!.uploadDate));

      return acc;
    }, {} as WeeklySongs);
  }, [data]);
  
  const sortedWeeks = Object.keys(weeklySongs).sort().reverse();
  
  const MetricDisplay = ({ icon: Icon, title, value, subValue, colorClass }: { icon: React.ElementType, title: string, value: string | React.ReactNode, subValue?: string | React.ReactNode, colorClass?: string }) => (
    <div className="flex flex-col items-center justify-center text-center p-3 rounded-lg border bg-card/50 h-full">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={cn("size-5", colorClass ?? 'text-primary')} />
        <p className="text-sm font-medium">{title}</p>
      </div>
      <div className="text-2xl font-bold">{value}</div>
       {subValue && <div className="text-xs text-muted-foreground">{subValue}</div>}
    </div>
  );

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Weekly Song Analysis</CardTitle>
        <CardDescription>A detailed breakdown of songs used in services each week, including an intensity curve and FMW principle adherence.</CardDescription>
      </CardHeader>
      <CardContent>
        {sortedWeeks.length > 0 ? (
          <Accordion type="multiple" className="w-full" defaultValue={sortedWeeks}>
            {sortedWeeks.map(weekKey => (
              <AccordionItem value={weekKey} key={weekKey}>
                <AccordionTrigger className="font-semibold text-lg">{weeklySongs[weekKey].weekLabel}</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-6">
                    {weeklySongs[weekKey].services.map((service, index) => {
                        const serviceAssignments = assignments[service.videoId] || {};
                        const newSongsInServiceCount = service.songs.filter(s => (songFrequency.get(s.title) || 0) <= NEW_SONG_THRESHOLD).length;
                        
                        const newSongAdherence = newSongsInServiceCount <= worshipSettings.newSongsPerWeek 
                          ? 100 
                          : Math.max(0, (1 - (newSongsInServiceCount - worshipSettings.newSongsPerWeek) / worshipSettings.newSongsPerWeek)) * 100;
                        
                        const genreCounts = service.songs.reduce((acc, song) => {
                            acc[song.genre] = (acc[song.genre] || 0) + 1;
                            return acc;
                        }, {} as Record<string, number>);
                        const totalSongs = service.songs.length;
                        
                        const genreBarData = totalSongs > 0 ? [{
                            name: 'genre-mix',
                            ...Object.keys(genreChartConfig).reduce((acc, genre) => {
                                const typedGenre = genre as keyof typeof genreChartConfig;
                                acc[typedGenre] = ((genreCounts[typedGenre] || 0) / totalSongs) * 100;
                                return acc;
                            }, {} as Record<keyof typeof genreChartConfig, number>),
                        }] : [];
                        
                        return (
                      <div key={index} className="p-4 rounded-lg border">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                            <div>
                                <p className="font-semibold text-lg">{service.thematicConsistency}</p>
                                <p className="text-sm text-muted-foreground">{service.videoTitle}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor={`leader-select-${service.videoId}`}>Praise Leader</Label>
                                    <Select 
                                        value={serviceAssignments.praiseLeaderId}
                                        onValueChange={(value) => handleAssignmentChange(service.videoId, 'praiseLeaderId', value)}
                                    >
                                        <SelectTrigger id={`leader-select-${service.videoId}`} className="w-full">
                                            <SelectValue placeholder="Assign Leader" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="unassigned">Unassigned</SelectItem>
                                            {praiseLeaders.map(leader => (
                                                <SelectItem key={leader.id} value={leader.id}>{leader.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor={`team-select-${service.videoId}`}>Praise Team</Label>
                                    <Select
                                        value={serviceAssignments.praiseTeam}
                                        onValueChange={(value) => handleAssignmentChange(service.videoId, 'praiseTeam', value)}
                                    >
                                        <SelectTrigger id={`team-select-${service.videoId}`} className="w-full">
                                            <SelectValue placeholder="Assign Team" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="unassigned">Unassigned</SelectItem>
                                            {AVAILABLE_TEAMS.map(team => (
                                                <SelectItem key={team.value} value={team.value}>{team.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <Card className="bg-muted/50 mb-6">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base">FMW Song Principles</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                               <MetricDisplay 
                                    icon={CheckCircle2}
                                    title="Thematic Coherence"
                                    value={`${service.coherenceScore}%`}
                                    subValue={<Progress value={service.coherenceScore} className="h-2 w-24 mx-auto mt-1" />}
                                    colorClass={service.coherenceScore > 85 ? 'text-green-500' : service.coherenceScore > 60 ? 'text-yellow-500' : 'text-destructive'}
                               />
                                <div className="flex flex-col items-center justify-center text-center p-3 rounded-lg border bg-card/50 h-full">
                                     <div className="flex items-center gap-2 mb-1">
                                        <Percent className="size-5 text-primary" />
                                        <p className="text-sm font-medium">Genre Mix</p>
                                    </div>
                                    <ChartContainer config={genreChartConfig} className="h-10 w-full max-w-sm mt-2">
                                        <BarChart accessibilityLayer data={genreBarData} layout="vertical" margin={{left: 0, right: 0}}>
                                            <XAxis type="number" hide domain={[0, 100]} />
                                            <YAxis type="category" dataKey="name" hide />
                                            {Object.keys(genreChartConfig).map((genre) => (
                                                <Bar key={genre} dataKey={genre} stackId="a" fill={(genreChartConfig[genre as keyof typeof genreChartConfig] as any).color} layout="vertical" radius={5}>
                                                     <LabelList
                                                        dataKey={genre}
                                                        position="center"
                                                        formatter={(value: number) => {
                                                            if (value < 10) return null;
                                                            return `${value.toFixed(0)}% ${genre}`;
                                                        }}
                                                        className="fill-primary-foreground text-xs font-semibold"
                                                    />
                                                </Bar>
                                            ))}
                                        </BarChart>
                                    </ChartContainer>
                                </div>

                                <MetricDisplay
                                    icon={Music}
                                    title="New Songs Intro'd"
                                    value={`${newSongsInServiceCount}`}
                                    subValue={
                                        <div className="flex flex-col items-center justify-center gap-1">
                                            <span>{cumulativeNewSongsCount} new songs this period</span>
                                            <span>Weekly Adherence: {newSongAdherence.toFixed(0)}%</span>
                                        </div>
                                    }
                                    colorClass={newSongAdherence >= 100 ? 'text-green-500' : 'text-destructive'}
                                />
                            </CardContent>
                        </Card>
                        
                        <div className="space-y-6">
                            <div>
                                <h4 className="font-medium mb-2">Song Set Details</h4>
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Song Title</TableHead>
                                                <TableHead>Genre</TableHead>
                                                <TableHead>BPM</TableHead>
                                                <TableHead>Adoration/Revelation</TableHead>
                                                <TableHead>Key Themes</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {service.songs.map((song, songIndex) => {
                                            const isNew = (songFrequency.get(song.title) || 0) <= NEW_SONG_THRESHOLD;
                                            return (
                                                <TableRow key={songIndex}>
                                                    <TableCell className="font-medium">{song.title}</TableCell>
                                                    <TableCell>{song.genre}</TableCell>
                                                    <TableCell>{song.bpm}</TableCell>
                                                    <TableCell>{song.adorationRevelation}</TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-wrap gap-1">
                                                            {song.keyThemes.map(theme => <Badge key={theme} variant="secondary">{theme}</Badge>)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {isNew ? (
                                                            <Badge variant="destructive">New</Badge>
                                                        ) : (
                                                            <Badge variant="outline">Known</Badge>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                            
                            {service.songs.length > 1 && (
                                <div>
                                    <h4 className="font-medium mb-2">Worship Intensity Curve</h4>
                                    <ChartContainer config={intensityChartConfig} className="h-[200px] w-full">
                                        <LineChart
                                            data={service.songs.map((s, i) => ({ name: `Song ${i+1}`, bpm: s.bpm }))}
                                            margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 10', 'dataMax + 10']} />
                                            <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                                            <Line type="monotone" dataKey="bpm" stroke="hsl(var(--primary))" strokeWidth={2} />
                                        </LineChart>
                                    </ChartContainer>
                                </div>
                            )}
                        </div>
                      </div>
                    )})}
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
