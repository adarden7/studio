'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { searchForChannels } from '@/app/actions/dashboard.actions';
import type { Channel } from '@/lib/types';
import { ChannelSearchResults } from './channel-search-results';
import Image from 'next/image';

const formSchema = z.object({
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
  channelSearch: z.string().optional(),
});

export type ChannelFormValues = {
  channels: Channel[];
  apiKey: string;
};

type ChannelFormProps = {
  onSave: (values: { channelIds: string[], apiKey: string }) => void;
  isUpdating: boolean;
};

export function ChannelForm({ onSave, isUpdating }: ChannelFormProps) {
  const [selectedChannels, setSelectedChannels] = useState<Channel[]>([]);
  const [searchResults, setSearchResults] = useState<Channel[]>([]);
  const [isSearching, startSearchTransition] = useTransition();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      apiKey: '',
      channelSearch: '',
    },
  });

  useEffect(() => {
    const savedApiKey = localStorage.getItem('worship-insights-apikey');
    if (savedApiKey) {
      form.setValue('apiKey', savedApiKey);
    }
  }, [form]);

  const handleSearch = (query: string) => {
    if (query.length < 3) {
        setSearchResults([]);
        return;
    };
    startSearchTransition(async () => {
      const results = await searchForChannels(query, form.getValues('apiKey'));
      setSearchResults(results);
    });
  };

  const handleSelectChannel = (channel: Channel) => {
    if (selectedChannels.length < 5 && !selectedChannels.some(c => c.id === channel.id)) {
      setSelectedChannels(prev => [...prev, channel]);
    }
    form.setValue('channelSearch', '');
    setSearchResults([]);
  }

  const handleRemoveChannel = (channelId: string) => {
    setSelectedChannels(prev => prev.filter(c => c.id !== channelId));
  };
  
  function onSubmit() {
    if (selectedChannels.length === 0) {
        form.setError('channelSearch', { type: 'manual', message: 'Please select at least one channel.'});
        return;
    }
    const ids = selectedChannels.map(c => c.id);
    onSave({ channelIds: ids, apiKey: form.getValues('apiKey') });
  }

  return (
    <div className="mx-auto max-w-xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter your YouTube API key, then search for and select 1 to 5 channels to analyze.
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
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <FormControl>
                        <Input
                          placeholder="Search by channel name or @handle..."
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            handleSearch(e.target.value);
                          }}
                          className="pl-10"
                        />
                      </FormControl>
                    </div>
                     <FormDescription>
                      Begin typing to search for channels.
                    </FormDescription>
                    <FormMessage />
                    <ChannelSearchResults
                      isLoading={isSearching}
                      results={searchResults}
                      onSelect={handleSelectChannel}
                    />
                  </FormItem>
                )}
              />

              {selectedChannels.length > 0 && (
                <div className="space-y-3">
                    <FormLabel>Selected Channels ({selectedChannels.length}/5)</FormLabel>
                    <div className="space-y-2 rounded-md border p-3">
                        {selectedChannels.map(channel => (
                            <div key={channel.id} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Image src={channel.avatarUrl} alt={channel.name} width={32} height={32} className="rounded-full" />
                                    <span className="text-sm font-medium">{channel.name}</span>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveChannel(channel.id)} className="h-7 w-7">
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
              )}

              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isUpdating || selectedChannels.length === 0}>
                {isUpdating ? <Loader2 className="animate-spin" /> : 'Analyze Channels'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
