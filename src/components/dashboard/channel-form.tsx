'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

const formSchema = z.object({
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
  channelId: z.string().min(1, 'Please enter a YouTube Channel ID.'),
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
      channelId: '',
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
        if (Array.isArray(ids) && ids.length > 0) {
          form.setValue('channelId', ids[0]); // Load the first saved ID
        }
      } catch(e) {
        console.error("Could not parse saved channels", e);
      }
    }
  }, [form]);
  
  function onSubmit(values: z.infer<typeof formSchema>) {
    // Pass the single ID as an array to the onSave handler
    onSave({ channelIds: [values.channelId.trim()], apiKey: values.apiKey });
  }

  return (
    <div className="mx-auto max-w-xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter your YouTube API key and a channel ID to analyze.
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
                name="channelId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube Channel ID</FormLabel>
                     <FormControl>
                      <Input
                        placeholder="Enter a YouTube Channel ID"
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
                {isUpdating ? <Loader2 className="animate-spin" /> : 'Analyze Channel'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
