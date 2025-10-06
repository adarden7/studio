
'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Loader2, X, Search, ArrowRight } from 'lucide-react';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { searchForChannels, getVideosForSelection } from '@/app/actions/dashboard.actions';
import { useDebounce } from '@/hooks/use-debounce';
import type { Channel, SelectableVideo, VideoFilters } from '@/lib/types';
import { ChannelSearchResults } from './channel-search-results';
import { MultiSelectCalendar } from './multi-select-calendar';
import Image from 'next/image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { startOfMonth, subMonths } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';

const formSchema = z.object({
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
  channelSearch: z.string().optional(),
});

type ChannelFormProps = {
  onSave: (values: { videoIds: string[], apiKey: string }) => void;
  isUpdating: boolean;
  hasExistingData: boolean;
};

export function ChannelForm({ onSave, isUpdating, hasExistingData }: ChannelFormProps) {
  const [setupStep, setSetupStep] = useState<'channels' | 'videos'>('channels');
  const [selectedChannels, setSelectedChannels] = useState<Channel[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Channel[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectableVideos, setSelectableVideos] = useState<SelectableVideo[]>([]);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [videoFilters, setVideoFilters] = useState<VideoFilters>({ eventType: 'completed', videoDuration: 'any' });
  const [numberOfMonths, setNumberOfMonths] = useState(3);
  
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { apiKey: '' },
  });

  useEffect(() => {
    const savedApiKey = localStorage.getItem('worship-insights-apikey');
    if (savedApiKey) {
      form.setValue('apiKey', savedApiKey);
    }
  }, [form]);

  const handleSearch = useCallback(async (query: string) => {
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    const results = await searchForChannels(query, form.getValues('apiKey'));
    setSearchResults(results);
    setIsSearching(false);
  }, [form]);

  useEffect(() => {
    handleSearch(debouncedSearchQuery);
  }, [debouncedSearchQuery, handleSearch]);

  const addChannel = (channel: Channel) => {
    if (!selectedChannels.some(c => c.id === channel.id)) {
      setSelectedChannels(prev => [...prev, channel]);
    }
    setSearchQuery('');
    setSearchResults([]);
  };
  
  const removeChannel = (channelId: string) => {
    setSelectedChannels(prev => prev.filter(c => c.id !== channelId));
  };

  const handleProceedToVideos = useCallback(async () => {
    setIsSearching(true);
    const channelIds = selectedChannels.map(c => c.id);
    const videos = await getVideosForSelection(channelIds, form.getValues('apiKey'), videoFilters);
    setSelectableVideos(videos);
    
    // Auto-select all fetched videos initially
    setSelectedVideoIds(videos.map(v => v.id));
    
    // Auto-select all dates where there are videos
    const allVideoDates = videos.map(v => new Date(new Date(v.uploadDate).toDateString()));
    const uniqueDates = Array.from(new Set(allVideoDates.map(d => d.getTime()))).map(t => new Date(t));
    setSelectedDates(uniqueDates);

    setSetupStep('videos');
    setIsSearching(false);
  }, [selectedChannels, form, videoFilters]);
  
  useEffect(() => {
    if (setupStep === 'videos' && selectedChannels.length > 0) {
        handleProceedToVideos();
    }
  }, [videoFilters, setupStep, selectedChannels, handleProceedToVideos]);
  
  const availableVideoDates = useMemo(() => {
      return selectableVideos.map(v => new Date(new Date(v.uploadDate).toDateString()));
  }, [selectableVideos]);

  const videosOnSelectedDates = useMemo(() => {
    const selectedDateStrs = new Set(selectedDates.map(d => d.toDateString()));
    return selectableVideos
      .filter(v => selectedDateStrs.has(new Date(v.uploadDate).toDateString()))
      .sort((a,b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  }, [selectableVideos, selectedDates]);
  
  // When selected dates change, we should reflect this in the selected video IDs
  useEffect(() => {
    const visibleVideoIds = new Set(videosOnSelectedDates.map(v => v.id));
    setSelectedVideoIds(prev => prev.filter(id => visibleVideoIds.has(id)));
  }, [selectedDates, videosOnSelectedDates]);


  function onSubmit() {
    onSave({ videoIds: selectedVideoIds, apiKey: form.getValues('apiKey') });
  }

  const handleBackToChannels = () => {
    setSelectableVideos([]);
    setSelectedDates([]);
    setSelectedVideoIds([]);
    setSetupStep('channels');
  };

  const handleVideoSelection = (videoId: string, isSelected: boolean) => {
    setSelectedVideoIds(prev => isSelected ? [...prev, videoId] : prev.filter(id => id !== videoId));
  };
  
  const handleSelectAllVisible = () => {
    const visibleIds = videosOnSelectedDates.map(v => v.id);
    setSelectedVideoIds(currentIds => {
      const newIds = new Set([...currentIds, ...visibleIds]);
      return Array.from(newIds);
    });
  };

  const handleSelectNone = () => {
    const visibleIds = new Set(videosOnSelectedDates.map(v => v.id));
    setSelectedVideoIds(currentIds => currentIds.filter(id => !visibleIds.has(id)));
  };

  return (
    <div className="mx-auto max-w-4xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
          <Form {...form}>
            {setupStep === 'channels' ? (
              <>
                <CardHeader>
                  <CardTitle>Step 1: Select Channels</CardTitle>
                  <CardDescription>
                    Enter your YouTube API key, then search for and add the channels you want to analyze.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6 max-w-2xl mx-auto">
                      <FormField
                        control={form.control}
                        name="apiKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>YouTube API Key</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="Enter your YouTube Data API Key"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="channelSearch"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Search for Channels</FormLabel>
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <FormControl>
                                <Input
                                  placeholder="e.g., 'Elevation Church' or '@elevationchurch'"
                                  {...field}
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  className="pl-10"
                                />
                              </FormControl>
                              <ChannelSearchResults
                                  isLoading={isSearching}
                                  results={searchResults}
                                  onSelect={addChannel}
                                />
                            </div>
                            <FormDescription>
                              Search by channel name or YouTube handle.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {selectedChannels.length > 0 && (
                        <div className="space-y-3">
                            <FormLabel>Channels to Analyze</FormLabel>
                            <div className="space-y-2 rounded-md border p-3">
                                {selectedChannels.map(channel => (
                                    <div key={channel.id} className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Image src={channel.avatarUrl} alt={channel.name} width={32} height={32} className="rounded-full" />
                                            <span className="text-sm font-medium">{channel.name}</span>
                                        </div>
                                        <Button variant="ghost" size="icon" type="button" onClick={() => removeChannel(channel.id)} className="h-7 w-7">
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                      )}
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    {hasExistingData && <Button variant="outline" onClick={() => window.location.reload()}>Go to Dashboard</Button>}
                    <Button onClick={handleProceedToVideos} disabled={isUpdating || isSearching || selectedChannels.length === 0}>
                        {isSearching ? <Loader2 className="animate-spin" /> : <>Select Videos <ArrowRight className="ml-2 h-4 w-4" /></>}
                    </Button>
                </CardFooter>
              </>
            ) : (
              <>
                <CardHeader>
                    <CardTitle>Step 2: Select Services</CardTitle>
                    <CardDescription>
                      Choose the dates and specific services you want to analyze.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormItem>
                        <FormLabel>Service Type</FormLabel>
                        <Select value={videoFilters.eventType} onValueChange={(value) => setVideoFilters(f => ({ ...f, eventType: value as VideoFilters['eventType']}))}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select service type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="completed">Past Services</SelectItem>
                                <SelectItem value="live">Live Now</SelectItem>
                                <SelectItem value="upcoming">Upcoming</SelectItem>
                                <SelectItem value="any">Any</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                    <FormItem>
                        <FormLabel>Duration</FormLabel>
                        <Select value={videoFilters.videoDuration} onValueChange={(value) => setVideoFilters(f => ({ ...f, videoDuration: value as VideoFilters['videoDuration']}))}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select duration" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="any">Any</SelectItem>
                                <SelectItem value="short">Short (&lt; 4 min)</SelectItem>
                                <SelectItem value="medium">Medium (4-20 min)</SelectItem>
                                <SelectItem value="long">Long (&gt; 20 min)</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                     <FormItem>
                        <FormLabel>Months</FormLabel>
                        <Select value={String(numberOfMonths)} onValueChange={(value) => setNumberOfMonths(Number(value))}>
                            <SelectTrigger>
                                <SelectValue placeholder="Months to show" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1">1 Month</SelectItem>
                                <SelectItem value="2">2 Months</SelectItem>
                                <SelectItem value="3">3 Months</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                  </div>

                  {isSearching ? (
                    <div className="flex justify-center items-center h-96">
                        <Loader2 className="animate-spin text-primary" size={32} />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
                      <MultiSelectCalendar
                          selected={selectedDates}
                          onSelect={setSelectedDates}
                          availableDates={availableVideoDates}
                          month={startOfMonth(subMonths(new Date(), numberOfMonths - 1))}
                          numberOfMonths={numberOfMonths}
                      />
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <h4 className="font-semibold text-lg">Services on Selected Dates</h4>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={handleSelectAllVisible}>Select All</Button>
                                <Button variant="outline" size="sm" onClick={handleSelectNone}>Select None</Button>
                            </div>
                        </div>
                         <ScrollArea className="h-80 rounded-md border">
                            <div className="p-4 space-y-3">
                                {videosOnSelectedDates.length > 0 ? videosOnSelectedDates.map(video => (
                                    <div key={video.id} className="flex items-start gap-3 rounded-md bg-muted/50 p-3">
                                        <Checkbox 
                                            id={`video-${video.id}`} 
                                            checked={selectedVideoIds.includes(video.id)}
                                            onCheckedChange={(checked) => handleVideoSelection(video.id, !!checked)}
                                            className="mt-1"
                                        />
                                        <div className="grid gap-1.5 leading-none">
                                            <label htmlFor={`video-${video.id}`} className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                              {video.title}
                                            </label>
                                            <p className="text-sm text-muted-foreground">{video.channel.name} - {new Date(video.uploadDate).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center text-muted-foreground p-8">
                                        <p>No services found for the selected dates.</p>
                                        <p className="text-xs mt-2">Try selecting different dates on the calendar.</p>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                      </div>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button variant="outline" onClick={handleBackToChannels}>Back</Button>
                  <Button onClick={onSubmit} disabled={isUpdating || selectedVideoIds.length === 0}>
                    {isUpdating ? <Loader2 className="animate-spin" /> : `Analyze ${selectedVideoIds.length} Service(s)`}
                  </Button>
                </CardFooter>
              </>
            )}
          </Form>
      </Card>
    </div>
  );
}
