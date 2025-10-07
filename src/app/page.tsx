
'use client';

import { useState, useEffect, useMemo } from 'react';
import type { AnalyzedVideo, Channel } from '@/lib/types';
import { Dashboard } from '@/components/dashboard/dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarGroup, SidebarGroupLabel, SidebarSeparator } from '@/components/ui/sidebar';
import { AreaChart, ListVideo, Music4, Telescope, Filter, X, Music, Layers, ClipboardCheck, TrendingUp, Settings, BarChart3 } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { MOCK_ANALYSIS_DATA } from '@/lib/mock-data';
import { SettingsPage } from '@/components/settings/settings-page';

const LoadingSkeleton = () => (
  <div className="space-y-8">
    <div className="flex items-center justify-between">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-10 w-36" />
    </div>
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <Card>
        <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
        <CardContent><Skeleton className="h-64 w-full" /></CardContent>
      </Card>
      <Card>
        <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
        <CardContent><Skeleton className="h-64 w-full" /></CardContent>
      </Card>
    </div>
    <Card>
      <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </CardContent>
    </Card>
  </div>
);

type AnalysisView = 'all' | 'composition' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends' | 'settings';

export default function Home() {
  const [analysisData, setAnalysisData] = useState<AnalyzedVideo[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState<AnalysisView>('all');

  // Filters
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [selectedChannelFilters, setSelectedChannelFilters] = useState<string[]>([]);
  
  useEffect(() => {
    // Load mock data on component mount
    setAnalysisData(MOCK_ANALYSIS_DATA);
    setIsLoading(false);
  }, []);

  const uniqueChannels = useMemo(() => {
    if (!analysisData) return [];
    const seen = new Set<string>();
    return analysisData.reduce((acc, video) => {
      if (!seen.has(video.channel.id)) {
        seen.add(video.channel.id);
        acc.push(video.channel);
      }
      return acc;
    }, [] as Channel[]);
  }, [analysisData]);
  
  useEffect(() => {
    if (uniqueChannels.length > 0 && selectedChannelFilters.length === 0) {
      setSelectedChannelFilters(uniqueChannels.map(c => c.id));
    }
  }, [uniqueChannels, selectedChannelFilters.length]);

  const filteredData = useMemo(() => {
    if (!analysisData) return [];
    let filtered = analysisData;
    
    // Date range filter
    if (dateRange?.from) {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.uploadDate);
        return itemDate >= (dateRange.from as Date);
      });
    }
    if (dateRange?.to) {
        filtered = filtered.filter(item => {
            const itemDate = new Date(item.uploadDate);
            return itemDate <= (dateRange.to as Date);
        });
    }

    // Channel filter
    if (selectedChannelFilters.length > 0 && uniqueChannels.length > 1) {
      filtered = filtered.filter(item => selectedChannelFilters.includes(item.channel.id));
    }
    
    return filtered;
  }, [analysisData, dateRange, selectedChannelFilters, uniqueChannels]);
  
  const handleChannelFilterChange = (channelId: string, isChecked: boolean) => {
    setSelectedChannelFilters(prev => 
      isChecked 
        ? [...prev, channelId] 
        : prev.filter(id => id !== channelId)
    );
  };
  
  const clearFilters = () => {
    setDateRange(undefined);
    setSelectedChannelFilters(uniqueChannels.map(c => c.id));
  }

  const Nav = () => {
    const { state } = useSidebar();
    const collapsible = state === "collapsed";

    return (
        <Sidebar>
            <SidebarHeader>
                 <div className="flex items-center gap-3 p-1">
                    <div className="bg-primary/10 text-primary p-2 rounded-lg">
                    <Music4 className="size-6" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
                    Worship Insights
                    </h1>
                </div>
            </SidebarHeader>
            <SidebarContent>
                <SidebarMenu>
                    <SidebarGroup>
                        <SidebarGroupLabel>Views</SidebarGroupLabel>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'all'} onClick={() => setActiveView('all')} tooltip={collapsible ? 'All sections' : undefined}><Telescope />All Sections</SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'scorecard'} onClick={() => setActiveView('scorecard')} tooltip={collapsible ? 'FMW Scorecard' : undefined}><ClipboardCheck />FMW Scorecard</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'composition'} onClick={() => setActiveView('composition')} tooltip={collapsible ? 'Service composition' : undefined}><AreaChart />Service Composition</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'structure'} onClick={() => setActiveView('structure')} tooltip={collapsible ? 'Service structure' : undefined}><Layers />Service Structure</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'deep-dive'} onClick={() => setActiveView('deep-dive')} tooltip={collapsible ? 'Content deep-dive' : undefined}><ListVideo />Content Deep Dive</SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'song-trends'} onClick={() => setActiveView('song-trends')} tooltip={collapsible ? 'Song Trends' : undefined}><BarChart3 />Song Trends</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'trends'} onClick={() => setActiveView('trends')} tooltip={collapsible ? 'Segment Trends' : undefined}><TrendingUp />Segment Trends</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'engagement'} onClick={() => setActiveView('engagement')} tooltip={collapsible ? 'Engagement' : undefined}><AreaChart />Engagement</SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarGroup>
                </SidebarMenu>
                <SidebarSeparator />
                 <SidebarGroup>
                    <SidebarGroupLabel className="flex items-center gap-2"><Filter size={16} />Filters</SidebarGroupLabel>
                    <div className="p-2 space-y-4 group-data-[collapsible=icon]:hidden">
                        <div>
                            <Label className="text-xs text-muted-foreground">Date Range</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className="w-full justify-start text-left font-normal mt-1"
                                    >
                                    {dateRange?.from ? (
                                        dateRange.to ? (
                                        <>
                                            {new Date(dateRange.from).toLocaleDateString()} - {new Date(dateRange.to).toLocaleDateString()}
                                        </>
                                        ) : (
                                            new Date(dateRange.from).toLocaleDateString()
                                        )
                                    ) : (
                                        <span>Pick a date range</span>
                                    )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={dateRange?.from}
                                        selected={dateRange}
                                        onSelect={setDateRange}
                                        numberOfMonths={2}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                        {uniqueChannels.length > 1 && (
                            <div>
                                <Label className="text-xs text-muted-foreground">Channels</Label>
                                <div className="space-y-2 mt-1">
                                    {uniqueChannels.map(channel => (
                                        <div key={channel.id} className="flex items-center space-x-2">
                                            <Checkbox 
                                                id={`filter-${channel.id}`} 
                                                checked={selectedChannelFilters.includes(channel.id)} 
                                                onCheckedChange={(checked) => handleChannelFilterChange(channel.id, !!checked)}
                                            />
                                            <Label htmlFor={`filter-${channel.id}`} className="text-sm font-normal">{channel.name}</Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        <Button variant="ghost" size="sm" onClick={clearFilters} className="w-full justify-start text-muted-foreground">
                            <X className="mr-2 h-4 w-4" /> Clear Filters
                        </Button>
                    </div>
                </SidebarGroup>
                <SidebarSeparator />
                <SidebarMenu>
                    <SidebarGroup>
                        <SidebarGroupLabel>Configuration</SidebarGroupLabel>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'settings'} onClick={() => setActiveView('settings')} tooltip={collapsible ? 'Settings' : undefined}><Settings />Settings</SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarGroup>
                </SidebarMenu>
            </SidebarContent>
        </Sidebar>
    );
  };

  const showDashboard = !isLoading && filteredData;
  const showSettings = activeView === 'settings';

  return (
    <div className="flex min-h-screen flex-col bg-background font-body">
      <div className="flex flex-1">
        <Nav />
        <div className="flex-1">
          <main className="flex-grow p-4 md:p-8">
            <div className="mx-auto w-full max-w-7xl">
              {isLoading ? (
                <LoadingSkeleton />
              ) : showSettings ? (
                <SettingsPage />
              ) : showDashboard ? (
                <Dashboard 
                    data={filteredData}
                    activeView={activeView} 
                />
              ) : (
                <Card><CardHeader><CardTitle>No Data</CardTitle><CardDescription>There was a problem loading the mock data.</CardDescription></CardHeader></Card>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
