'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { AnalyzedVideo, ApiSettings, SelectableVideo, RawVideo } from '@/lib/types';
import { Dashboard } from '@/components/dashboard/dashboard';
import { VideoSelection } from '@/components/dashboard/video-selection';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarGroup } from '@/components/ui/sidebar';
import { AreaChart, ListVideo, Music4, Telescope, Layers, ClipboardCheck, TrendingUp, Settings, BarChart3, AlertTriangle, Loader2, Database } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { getAnalysisData, getSelectableVideos } from './actions/dashboard.actions';
import { SettingsPage } from '@/components/settings/settings-page';
import { INITIAL_API_SETTINGS } from '@/lib/initial-data';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { setRawVideo, setAnalyzedVideo, setChannel } from '@/firebase/non-blocking-updates';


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

const LoadingState = ({ message, onCancel }: { message: string, onCancel?: () => void }) => (
    <Card className="w-full max-w-lg mx-auto">
        <CardHeader className="text-center">
            <CardTitle>Fetching & Analyzing Data</CardTitle>
            <CardDescription>This may take a few moments...</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{message}</p>
            {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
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


type AnalysisView = 'all' | 'deep-dive' | 'engagement' | 'song-trends' | 'structure' | 'scorecard' | 'trends' | 'settings' | 'raw-data' | 'raw-segment-data';
type AppState = 'initial' | 'loading' | 'selecting' | 'analyzing' | 'displaying' | 'error';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('initial');
  const [selectableVideos, setSelectableVideos] = useState<SelectableVideo[]>([]);
  const [analysisData, setAnalysisData] = useLocalStorage<(AnalyzedVideo | null)[] | null>('fmw-analysis-cache', null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AnalysisView>('all');
  
  const [apiSettings] = useLocalStorage<ApiSettings>('fmw-api-settings', INITIAL_API_SETTINGS);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [hydrated, setHydrated] = useState(false);
  
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Effect to handle anonymous sign-in
  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // Effect to persist data to Firestore after analysis is complete
  useEffect(() => {
    if (appState === 'displaying' && analysisData && firestore) {
      const persistedChannels = new Set<string>();
      
      const validAnalysisData = analysisData.filter((d): d is AnalyzedVideo => d !== null);

      for (const video of validAnalysisData) {
        // Persist channel data only once per analysis run
        if (video.channel && !persistedChannels.has(video.channel.id)) {
          setChannel(firestore, video.channel.id, video.channel);
          persistedChannels.add(video.channel.id);
        }

        // Persist raw video data
        const {
            id, title, description, viewCount, commentCount, uploadDate, duration, channelId
        } = video;
        const rawVideoData: RawVideo = { id, title, description, viewCount, commentCount, uploadDate, duration, channelId };
        setRawVideo(firestore, video.id, rawVideoData);

        // Persist analyzed data, picking only analysis-specific fields
        const {
            thematicConsistency,
            estimatedNumberOfSongs,
            songStyleClassification,
            keySongHymnList,
            segments,
            coherenceScore,
            alignmentRating,
            supportingEvidence,
        } = video;
        const analyzedData = {
            videoId: video.id,
            thematicConsistency,
            estimatedNumberOfSongs,
            songStyleClassification,
            keySongHymnList,
            // Storing the full segment with minutes, but AI output has start/end times
            serviceSegments: segments.map(({ durationInMinutes, ...rest }) => rest),
            coherenceScore,
            alignmentRating,
            supportingEvidence,
        };
        setAnalyzedVideo(firestore, video.id, analyzedData);
      }
    }
  }, [appState, analysisData, firestore]);

  const handleFetchVideos = useCallback(async (forceRefresh = false) => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAppState('loading');
    setActiveView('all'); // Go back to main view when fetching
    setError(null);
    setSelectableVideos([]);
    
    const { youtubeApiKey, channelIds } = apiSettings;

    if (!youtubeApiKey || channelIds.length === 0) {
        setAppState('initial');
        return; 
    }

    // Client-side caching for selectable videos
    if (!forceRefresh) {
        const cachedVideoList = localStorage.getItem('fmw-selectable-videos-cache');
        if (cachedVideoList) {
            const { timestamp, videos, settings } = JSON.parse(cachedVideoList);
            const cacheAge = Date.now() - timestamp;
            if (cacheAge < 3600000 && JSON.stringify(settings) === JSON.stringify(apiSettings)) { // 1 hour cache
                setSelectableVideos(videos);
                setAppState('selecting');
                return;
            }
        }
    }
    
    try {
      setLoadingMessage('Fetching video list from YouTube...');
      const videos = await getSelectableVideos(channelIds, youtubeApiKey);

      if (controller.signal.aborted) return;

      if (videos.length === 0) {
        throw new Error("No videos found in the last 30 days for the provided channel(s).");
      }
      
      localStorage.setItem('fmw-selectable-videos-cache', JSON.stringify({
          timestamp: Date.now(),
          videos: videos,
          settings: apiSettings,
      }));

      setSelectableVideos(videos);
      setAppState('selecting');
    } catch (e: any) {
       if (e.name !== 'AbortError') {
         console.error(e);
         setError(e.message || 'An unknown error occurred while fetching videos.');
         setAppState('error');
       }
    } finally {
        setLoadingMessage('');
    }
  }, [apiSettings]);

  const handleAnalyzeVideos = useCallback(async (videoIds: string[]) => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAppState('analyzing');
    setError(null);
    setAnalysisData(null);
    
    const { youtubeApiKey } = apiSettings;
    
    try {
      setLoadingMessage(`Analyzing ${videoIds.length} selected video(s)... (this can take a moment)`);
      const data = await getAnalysisData(videoIds, youtubeApiKey);
      
      if (controller.signal.aborted) return;
      
      if (!data || data.filter(Boolean).length === 0) {
          throw new Error("Analysis complete, but no valid data was returned. This may be due to API restrictions or data processing issues.");
      }

      setAnalysisData(data);
      setActiveView('all');
      setAppState('displaying');
    } catch (e: any) {
      if (e.name === 'AbortError') {
        console.log('Analysis aborted');
        setError('Analysis was cancelled.');
      } else {
        console.error(e);
        setError(e.message || 'An unknown error occurred during data analysis.');
      }
      setAppState('error');
    } finally {
        setLoadingMessage('');
    }
  }, [apiSettings, setAnalysisData]);


  useEffect(() => {
    // When settings change, or on first load with settings, try to fetch videos.
    if (hydrated && appState === 'initial' && !isUserLoading && user) {
        const { youtubeApiKey, channelIds } = apiSettings;
        if (youtubeApiKey && channelIds.length > 0) {
            handleFetchVideos(false);
        }
    }
  }, [apiSettings, hydrated, appState, handleFetchVideos, isUserLoading, user]);

  const handleCancel = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    setAppState('initial');
    setError('Operation was cancelled.');
  }

  const handleBackToSelection = () => {
    setAnalysisData(null);
    setAppState('selecting');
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
                            <SidebarMenuButton isActive={activeView === 'raw-data'} onClick={() => setActiveView('raw-data')} tooltip={collapsible ? 'Raw Data' : undefined}><Database />Raw Data</SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton isActive={activeView === 'raw-segment-data'} onClick={() => setActiveView('raw-segment-data')} tooltip={collapsible ? 'Audit AI Results' : undefined}><Database />Audit AI Results</SidebarMenuButton>
                        </SidebarMenuItem>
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
    if (!hydrated || isUserLoading) {
      return <LoadingSkeleton />;
    }

    if (activeView === 'settings') {
      return <SettingsPage onFetchVideos={() => handleFetchVideos(true)} />;
    }

    switch (appState) {
        case 'initial':
            return <InitialState onGoToSettings={() => setActiveView('settings')} />;
        case 'loading':
            return <LoadingState message={loadingMessage} onCancel={handleCancel} />;
        case 'selecting':
             return <VideoSelection videos={selectableVideos} onAnalyze={handleAnalyzeVideos} onCancel={handleCancel} onRefresh={() => handleFetchVideos(true)} />;
        case 'analyzing':
            return <LoadingState message={loadingMessage} onCancel={handleCancel} />;
        case 'displaying':
            if (analysisData) {
                const validData = analysisData.filter((d): d is AnalyzedVideo => d !== null);
                if (validData.length > 0) {
                    return <Dashboard data={validData} onBack={handleBackToSelection} activeView={activeView} setActiveView={setActiveView} />;
                }
            }
            return <ErrorState error="No analysis data to display." onRetry={() => handleFetchVideos(false)} onGoToSettings={() => setActiveView('settings')} />;
        case 'error':
             return <ErrorState error={error || 'An unknown error occurred.'} onRetry={() => handleFetchVideos(false)} onGoToSettings={() => setActiveView('settings')} />;
        default:
            return <LoadingSkeleton />;
    }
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
