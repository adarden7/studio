'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Loader2, X, Plus } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { searchForChannels } from '@/app/actions/dashboard.actions';
import { useDebounce } from '@/hooks/use-debounce';
import type { Channel } from '@/lib/types';
import { ChannelSearchResults } from './channel-search-results';
import Image from 'next/image';

const formSchema = z.object({
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
  channelSearch: z.string().optional(),
});

type ChannelFormProps = {
  onSave: (values: { channelIds: string[], apiKey: string }) => void;
  isUpdating: boolean;
};

export function ChannelForm({ onSave, isUpdating }: ChannelFormProps) {
  const [selectedChannels, setSelectedChannels] = useState<Channel[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Channel[]>([]);
  const [isSearching, setIsSearching] = useState(false);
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
    // Note: We don't load saved channels here anymore, user will add them.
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

  function onSubmit() {
    const channelIds = selectedChannels.map(c => c.id);
    onSave({ channelIds, apiKey: form.getValues('apiKey') });
  }

  return (
    <div className="mx-auto max-w-2xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter your YouTube API key, then search for and add the channels you want to analyze.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                      <FormControl>
                        <Input
                          placeholder="e.g., 'Elevation Church' or '@elevationchurch'"
                          {...field}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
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

              <Button type="submit" className="w-full" disabled={isUpdating || selectedChannels.length === 0}>
                {isUpdating ? <Loader2 className="animate-spin" /> : `Analyze ${selectedChannels.length} Channel(s)`}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
