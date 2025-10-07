
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { AnalyzedVideo, ApiSettings } from '@/lib/types';
import { Dashboard } from '@/components/dashboard/dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarGroup } from '@/components/ui/sidebar';
import { AreaChart, ListVideo, Music4, Telescope, Layers, ClipboardCheck, TrendingUp, Settings, BarChart3, AlertTriangle, Loader2 } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { getAnalysisData, getVideosByChannelIds } from './actions/dashboard.actions';
import { SettingsPage } from '@/components/settings/settings-page';
import { INITIAL_API_SETTINGS } from '@/lib/initial-data';


const LoadingSkeleton = () => (
  <div className="space-y-8">
    <div className="flex items-center justify-between">
      <Skeleton className="h-9 w-72" />
    </div>
    <div className="space-y-4 rounded-lg border bg-card p-4">
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-10 w-full" />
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

const InitialState = ({ onGoToSettings }: { onGoToSettings: () => void }) => (
    <Card className="w-full max-w-lg mx-auto">
        <CardHeader className="text-center">
            <CardTitle>Welcome to Worship Insights</CardTitle>
            <CardDescription>To get started, please configure your YouTube API key and channel IDs in the settings.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
            <Button onClick={onGoToSettings}>Go to Settings</Button>
        </CardContent>
    </Card>
);

const LoadingState = ({ message, onCancel }: { message: string, onCancel: () => void }) => (
    <Card className="w-full max-w-lg mx-auto">
        <CardHeader className="text-center">
            <CardTitle>Fetching & Analyzing Data</CardTitle>
            <CardDescription>This may take a few moments...</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
        </CardContent>
    </Card>
);

const ErrorState = ({ error, onRetry, onGoToSettings }: { error: string, onRetry: () => void, onGoToSettings: () => void }) => (
     <Card className="w-full max-w-lg mx-auto">
        <CardHeader className="text-center">
             <div className="mx-auto bg-destructive/20 rounded-full p-2 w-fit mb-2">
                <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>An Error Occurred</CardTitle>
            <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-4">
            <Button variant="secondary" onClick={onRetry}>Retry</Button>
            <Button variant="outline" onClick={onGoToSettings}>Check Settings</Button>
        </CardContent>
    </Card>
);


type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends' | 'settings';

export default function Home() {
  const [analysisData, setAnalysisData] = useState<AnalyzedVideo[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AnalysisView>('all');
  
  const [apiSettings] = useLocalStorage<ApiSettings>('fmw-api-settings', INITIAL_API_SETTINGS);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setIsLoading(true);
    setError(null);
    setAnalysisData(null);
    
    const { youtubeApiKey, channelIds } = apiSettings;

    if (!youtubeApiKey || channelIds.length === 0) {
        setIsLoading(false);
        return; // Don't fetch if key or channels are missing
    }
    
    try {
      setLoadingMessage('Fetching video list from YouTube...');
      const videoIds = await getVideosByChannelIds(channelIds, youtubeApiKey);

      if (signal.aborted) return;

      if (videoIds.length === 0) {
        throw new Error("No recent videos found for the provided channel(s). Check the channel IDs or try a different date range.");
      }

      setLoadingMessage(`Found ${videoIds.length} videos. Analyzing content... (this can take a moment)`);
      const data = await getAnalysisData(videoIds, youtubeApiKey);
      
      if (signal.aborted) return;
      
      if (data.length === 0) {
          throw new Error("Analysis completed, but no valid data was returned. This may be due to API restrictions or data processing issues.");
      }

      setAnalysisData(data);
    } catch (e: any) {
      if (e.name === 'AbortError') {
        console.log('Fetch aborted');
        setError('Analysis was cancelled.');
      } else {
        console.error(e);
        setError(e.message || 'An unknown error occurred during data fetching and analysis.');
      }
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [apiSettings]);

  useEffect(() => {
    fetchData();

    return () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
    }
  }, [fetchData]);

  const handleCancel = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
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
            <SidebarContent className="flex-1">
                <SidebarMenu>
                    <SidebarGroup>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'all'} onClick={() => setActiveView('all')} tooltip={collapsible ? 'All sections' : undefined}><Telescope />All Sections</SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'scorecard'} onClick={() => setActiveView('scorecard')} tooltip={collapsible ? 'FMW Scorecard' : undefined}><ClipboardCheck />FMW Scorecard</SidebarMenuButton>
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
                 <SidebarMenu className="mt-auto">
                    <SidebarGroup>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'settings'} onClick={() => setActiveView('settings')} tooltip={collapsible ? 'Settings' : undefined}><Settings />Settings</SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarGroup>
                </SidebarMenu>
            </SidebarContent>
        </Sidebar>
    );
  };

  const renderContent = () => {
    if (activeView === 'settings') {
      return <SettingsPage onSettingsChanged={fetchData} />;
    }

    if (isLoading) {
      return loadingMessage ? <LoadingState message={loadingMessage} onCancel={handleCancel} /> : <LoadingSkeleton />;
    }
    
    if (error) {
      return <ErrorState error={error} onRetry={fetchData} onGoToSettings={() => setActiveView('settings')} />;
    }

    if (!analysisData) {
      return <InitialState onGoToSettings={() => setActiveView('settings')} />;
    }
    
    return <Dashboard data={analysisData} activeView={activeView} />;
  }


  return (
    <div className="flex min-h-screen flex-col bg-background font-body">
      <div className="flex flex-1">
        <Nav />
        <div className="flex-1">
          <main className="flex-grow p-4 md:p-8">
            <div className="mx-auto w-full max-w-7xl">
              {renderContent()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
