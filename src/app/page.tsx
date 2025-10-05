'use client';

import { useState, useEffect } from 'react';
import { getAnalysisData, validateApiKey } from '@/app/actions/dashboard.actions';
import type { AnalyzedVideo } from '@/lib/types';
import { ChannelForm, type ChannelFormValues } from '@/components/dashboard/channel-form';
import { Dashboard } from '@/components/dashboard/dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarTrigger } from '@/components/ui/sidebar';
import { AreaChart, ListVideo, Music4, Telescope } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';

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

type AnalysisView = 'all' | 'composition' | 'deep-dive' | 'engagement';


export default function Home() {
  const [channelIds, setChannelIds] = useState<string[]>([]);
  const [apiKey, setApiKey] = useState<string>('');
  const [analysisData, setAnalysisData] = useState<AnalyzedVideo[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeView, setActiveView] = useState<AnalysisView>('all');
  const { toast } = useToast();

  useEffect(() => {
    try {
      const savedChannels = localStorage.getItem('worship-insights-channels');
      const savedApiKey = localStorage.getItem('worship-insights-apikey');
      
      const ids = savedChannels ? JSON.parse(savedChannels) : [];
      
      if (savedApiKey) {
        setApiKey(savedApiKey);
      }

      if (ids && ids.length > 0 && savedApiKey) {
        setChannelIds(ids);
        handleFetchData(ids, savedApiKey);
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Failed to parse from localStorage", error);
      setIsLoading(false);
    }
  }, []);

  const handleFetchData = async (ids: string[], key: string) => {
    if (!key) {
      setIsLoading(false);
      return;
    }
    setIsUpdating(true);
    const data = await getAnalysisData(ids, key);
    setAnalysisData(data);
    setIsLoading(false);
    setIsUpdating(false);
  };

  const handleSave = async ({ channelIds: ids, apiKey: key }: ChannelFormValues) => {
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

    try {
      localStorage.setItem('worship-insights-channels', JSON.stringify(ids));
      localStorage.setItem('worship-insights-apikey', key);
      setChannelIds(ids);
      setApiKey(key);
      setAnalysisData(null);
      setIsLoading(true); // Show loading skeleton while fetching new data
      await handleFetchData(ids, key);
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
    setChannelIds([]);
    // Keep API key in state and local storage
    try {
      localStorage.removeItem('worship-insights-channels');
    } catch (error) {
      console.error("Failed to remove from localStorage", error);
    }
  };

  const showDashboard = !isLoading && analysisData && analysisData.length > 0;
  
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
                    <SidebarMenuItem>
                        <SidebarMenuButton isActive={activeView === 'all'} onClick={() => setActiveView('all')} tooltip={collapsible ? 'All sections' : undefined}><Telescope />All Sections</SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton isActive={activeView === 'composition'} onClick={() => setActiveView('composition')} tooltip={collapsible ? 'Service composition' : undefined}><AreaChart />Service Composition</SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton isActive={activeView === 'deep-dive'} onClick={() => setActiveView('deep-dive')} tooltip={collapsible ? 'Content deep-dive' : undefined}><ListVideo />Content Deep Dive</SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton isActive={activeView === 'engagement'} onClick={() => setActiveView('engagement')} tooltip={collapsible ? 'Engagement' : undefined}><AreaChart />Engagement</SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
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
            <div className="mx-auto max-w-7xl">
              {isLoading ? (
                <LoadingSkeleton />
              ) : showDashboard ? (
                <Dashboard data={analysisData} onUpdateChannels={handleUpdateChannels} activeView={activeView} />
              ) : (
                <ChannelForm onSave={handleSave} isUpdating={isUpdating} />
              )}
            </div>
          </main>
        </SidebarInset>
      </div>
    </div>
  );
}
