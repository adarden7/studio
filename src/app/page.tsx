
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { getAnalysisData, validateApiKey, getVideosByChannelIds } from '@/app/actions/dashboard.actions';
import type { AnalyzedVideo, Channel } from '@/lib/types';
import { Dashboard } from '@/components/dashboard/dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarGroup, SidebarGroupLabel, SidebarSeparator } from '@/components/ui/sidebar';
import { AreaChart, ListVideo, Music4, Telescope, Filter, X, Music, Layers, ClipboardCheck, Loader2 } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const CACHE_KEY = 'worship-insights-analysis-cache';
const CACHE_DURATION = 3 * 60 * 60 * 1000; // 3 hours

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

const InitialSetupForm = ({ onSave, isUpdating }: { onSave: (values: { channelIds: string[], apiKey: string }) => void, isUpdating: boolean }) => {
    const [apiKey, setApiKey] = useState('');
    const [channelIds, setChannelIds] = useState('');

    useEffect(() => {
        const savedApiKey = localStorage.getItem('worship-insights-apikey');
        if (savedApiKey) {
            setApiKey(savedApiKey);
        }
        const savedChannelIds = localStorage.getItem('worship-insights-channels');
        if (savedChannelIds) {
            try {
                const ids = JSON.parse(savedChannelIds);
                if(Array.isArray(ids)) {
                    setChannelIds(ids.join(', '));
                }
            } catch (e) {
                console.error("Could not parse channel IDs from local storage", e);
            }
        }
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const channelIdArray = channelIds.split(',').map(id => id.trim()).filter(id => id);
        onSave({ channelIds: channelIdArray, apiKey });
    }

    return (
        <div className="mx-auto max-w-2xl animate-in fade-in-50 duration-500">
            <form onSubmit={handleSubmit}>
                <Card className="bg-card/80">
                    <CardHeader>
                        <CardTitle>Worship Insights Setup</CardTitle>
                        <CardDescription>
                            Enter your YouTube API key and the channel IDs or handles you want to analyze.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                           <Label htmlFor="apiKey">YouTube API Key</Label>
                            <Input
                                id="apiKey"
                                type="password"
                                placeholder="Enter your YouTube Data API Key"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                required
                            />
                        </div>
                         <div>
                           <Label htmlFor="channelIds">Channel IDs or Handles</Label>
                            <Textarea
                                id="channelIds"
                                placeholder="Enter comma-separated YouTube channel IDs or handles, e.g., @ElevationChurch, UCEI_j_1G_R22v1g2M3t4w, @hillsong"
                                value={channelIds}
                                onChange={(e) => setChannelIds(e.target.value)}
                                required
                                rows={5}
                            />
                            <p className="text-sm text-muted-foreground mt-2">You can use the channel's handle (e.g., @channel-name) or its ID.</p>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end">
                        <Button type="submit" disabled={isUpdating}>
                            {isUpdating ? <Loader2 className="animate-spin" /> : 'Analyze Channels'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}

type AnalysisView = 'all' | 'composition' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard';

export default function Home() {
  const [channelFilters, setChannelFilters] = useState<string[]>([]);
  const [apiKey, setApiKey] = useState<string>('');
  const [analysisData, setAnalysisData] = useState<AnalyzedVideo[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeView, setActiveView] = useState<AnalysisView>('all');
  const { toast } = useToast();

  // Filters
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [selectedChannelFilters, setSelectedChannelFilters] = useState<string[]>([]);

  const handleFetchData = useCallback(async (channelIds: string[], key: string, forceRefresh = false) => {
    if (!key) {
      if (!forceRefresh) setIsLoading(false);
      return;
    }
    setIsUpdating(true);

    try {
        const videoIds = await getVideosByChannelIds(channelIds, key);
        if (videoIds.length === 0) {
            toast({
                variant: 'destructive',
                title: 'No Videos Found',
                description: 'Could not find recent videos for the provided channel IDs. Please check the IDs and your API key permissions.',
            });
            setAnalysisData(null);
            localStorage.removeItem(CACHE_KEY); // Clear stale cache
            return;
        }

        const data = await getAnalysisData(videoIds, key);
        
        // Save to cache
        const cacheData = {
          timestamp: new Date().getTime(),
          data: data,
          channels: channelIds,
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));

        setAnalysisData(data);
    } catch (error) {
        console.error("Error fetching analysis data:", error);
        toast({
            variant: "destructive",
            title: "Error Fetching Data",
            description: "An error occurred while fetching data from the YouTube API. Please check the console for details.",
        });
    } finally {
        setIsLoading(false);
        setIsUpdating(false);
    }
  }, [toast]);

  useEffect(() => {
    const loadInitialData = async () => {
        try {
            const savedApiKey = localStorage.getItem('worship-insights-apikey');
            const savedChannelIds = localStorage.getItem('worship-insights-channels');
            const cachedAnalysis = localStorage.getItem(CACHE_KEY);

            const ids = savedChannelIds ? JSON.parse(savedChannelIds) : [];

            if (savedApiKey) {
                setApiKey(savedApiKey);
            }
            
            if (cachedAnalysis) {
                const { timestamp, data, channels } = JSON.parse(cachedAnalysis);
                const isCacheFresh = (new Date().getTime() - timestamp) < CACHE_DURATION;
                const areChannelsSame = JSON.stringify(channels) === JSON.stringify(ids);

                if (isCacheFresh && areChannelsSame && data) {
                    toast({
                        title: "Loaded from Cache",
                        description: "Displaying cached data. Use 'Refresh Data' to get the latest.",
                    });
                    setAnalysisData(data);
                    setIsLoading(false);
                    return;
                }
            }

            if (ids && ids.length > 0 && savedApiKey) {
                await handleFetchData(ids, savedApiKey);
            } else {
                setIsLoading(false);
            }
        } catch (error) {
            console.error("Failed to initialize from localStorage", error);
            setIsLoading(false);
        }
    };
    loadInitialData();
  }, [handleFetchData, toast]);
  
  useEffect(() => {
    if (analysisData) {
      const uniqueIds = [...new Set(analysisData.map(d => d.channel.id))];
      setChannelFilters(uniqueIds);
      if(selectedChannelFilters.length === 0) {
        setSelectedChannelFilters(uniqueIds);
      }
    }
  }, [analysisData, selectedChannelFilters.length]);

  const handleSave = async ({ channelIds, apiKey: key }: { channelIds: string[], apiKey: string }) => {
    setIsUpdating(true);
    const validation = await validateApiKey(key);
    if (!validation.isValid) {
      toast({
        variant: 'destructive',
        title: 'Invalid API Key',
        description: validation.message || 'Please check your YouTube API key and try again.',
      });
      setIsUpdating(false);
      return;
    }

    if (channelIds.length === 0) {
        toast({
            variant: 'destructive',
            title: 'No Channel IDs Provided',
            description: 'Please enter at least one channel ID to analyze.',
        });
        setIsUpdating(false);
        return;
    }

    try {
      localStorage.setItem('worship-insights-channels', JSON.stringify(channelIds));
      localStorage.setItem('worship-insights-apikey', key);
      
      setAnalysisData(null);
      setSelectedChannelFilters([]); // Reset filters
      setIsLoading(true);
      await handleFetchData(channelIds, key, true);
    } catch (error) {
      console.error("Failed to save to localStorage", error);
      toast({
        variant: "destructive",
        title: "Error Saving Settings",
        description: "Could not save settings to local storage.",
      });
      setIsUpdating(false);
    }
  };
  
  const handleUpdateChannels = () => {
    setAnalysisData(null);
    setChannelFilters([]);
    setSelectedChannelFilters([]);
    try {
      localStorage.removeItem('worship-insights-channels');
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      console.error("Failed to remove from localStorage", error);
    }
  };

  const handleRefresh = () => {
      const savedChannelIds = localStorage.getItem('worship-insights-channels');
      const savedApiKey = localStorage.getItem('worship-insights-apikey');
      if (savedChannelIds && savedApiKey) {
          const ids = JSON.parse(savedChannelIds);
          setIsLoading(true);
          handleFetchData(ids, savedApiKey, true);
          toast({
              title: "Refreshing Data",
              description: "Fetching the latest information from YouTube.",
          });
      } else {
          toast({
              variant: "destructive",
              title: "Cannot Refresh",
              description: "No saved channels or API key to refresh from.",
          });
      }
  };


  const showDashboard = !isLoading && analysisData && analysisData.length > 0;
  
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
    setSelectedChannelFilters(channelFilters);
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
                            <SidebarMenuButton isActive={activeView === 'song-trends'} onClick={() => setActiveView('song-trends')} tooltip={collapsible ? 'Song trends' : undefined}><Music />Song Trends</SidebarMenuButton>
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
            </SidebarContent>
        </Sidebar>
    );
  };


  return (
    <div className="flex min-h-screen flex-col bg-background font-body">
      <div className="flex flex-1">
        {showDashboard && <Nav />}
        <SidebarInset className="flex-1">
          <main className="flex-grow p-4 md:p-8">
            <div className="mx-auto w-full max-w-7xl">
              {isLoading ? (
                <LoadingSkeleton />
              ) : showDashboard ? (
                <Dashboard 
                    data={filteredData} 
                    onUpdateChannels={handleUpdateChannels} 
                    onRefreshData={handleRefresh}
                    activeView={activeView} 
                    isUpdating={isUpdating}
                />
              ) : (
                <InitialSetupForm onSave={handleSave} isUpdating={isUpdating} />
              )}
            </div>
          </main>
        </SidebarInset>
      </div>
    </div>
  );
}

    