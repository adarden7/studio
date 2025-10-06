'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';

const formSchema = z.object({
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
  channelIds: z.string().min(1, 'Please enter at least one YouTube Channel ID.'),
});

type ChannelFormProps = {
  onSave: (values: { channelIds: string[], apiKey: string }) => void;
  isUpdating: boolean;
};

export function ChannelForm({ onSave, isUpdating }: ChannelFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      apiKey: '',
      channelIds: '',
    },
  });

  useEffect(() => {
    const savedApiKey = localStorage.getItem('worship-insights-apikey');
    if (savedApiKey) {
      form.setValue('apiKey', savedApiKey);
    }
    const savedChannels = localStorage.getItem('worship-insights-channels');
    if (savedChannels) {
      try {
        const ids = JSON.parse(savedChannels);
        if (Array.isArray(ids)) {
          form.setValue('channelIds', ids.join('\n'));
        }
      } catch(e) {
        console.error("Could not parse saved channels", e);
      }
    }
  }, [form]);
  
  function onSubmit(values: z.infer<typeof formSchema>) {
    const ids = values.channelIds.split('\n').map(id => id.trim()).filter(id => id);
    onSave({ channelIds: ids, apiKey: values.apiKey });
  }

  return (
    <div className="mx-auto max-w-xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter your YouTube API key and 1 to 5 channel IDs to analyze.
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
                name="channelIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube Channel IDs</FormLabel>
                     <FormControl>
                      <Textarea
                        placeholder="Enter up to 5 YouTube Channel IDs, one per line."
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                     <FormDescription>
                      You can find the Channel ID in the URL of a channel's homepage.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isUpdating}>
                {isUpdating ? <Loader2 className="animate-spin" /> : 'Analyze Channels'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
