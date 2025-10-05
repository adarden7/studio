'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

const formSchema = z.object({
  channelIds: z.string()
    .min(1, 'Please enter at least one channel ID.')
    .refine(value => {
      const ids = value.split('\n').filter(id => id.trim() !== '');
      return ids.length >= 2 && ids.length <= 5;
    }, 'Please enter between 2 and 5 channel IDs, each on a new line.'),
  apiKey: z.string().min(1, 'Please enter your YouTube API Key.'),
});

export type ChannelFormValues = {
  channelIds: string[];
  apiKey: string;
};

type ChannelFormProps = {
  onSave: (values: ChannelFormValues) => void;
  isUpdating: boolean;
};

export function ChannelForm({ onSave, isUpdating }: ChannelFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      channelIds: '',
      apiKey: '',
    },
  });

  useEffect(() => {
    const savedApiKey = localStorage.getItem('worship-insights-apikey');
    const savedChannels = localStorage.getItem('worship-insights-channels');
    if (savedApiKey) {
      form.setValue('apiKey', savedApiKey);
    }
    if (savedChannels) {
      try {
        const parsedChannels: string[] = JSON.parse(savedChannels);
        if (Array.isArray(parsedChannels)) {
          form.setValue('channelIds', parsedChannels.join('\n'));
        }
      } catch (e) {
        // ignore if parsing fails
      }
    }
  }, [form]);


  function onSubmit(values: z.infer<typeof formSchema>) {
    const ids = values.channelIds.split('\n').map(id => id.trim()).filter(id => id.length > 0);
    onSave({ channelIds: ids, apiKey: values.apiKey });
  }

  return (
    <div className="mx-auto max-w-xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter 2 to 5 YouTube Channel IDs and your YouTube API Key to begin.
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
                    <FormLabel>YouTube Channel IDs (2-5, one per line)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="UC_x5XG1OV2P6uZZ5FSM9Ttw\nUC-9-kyJtAg2_qVp5P7e_c7A"
                        className="min-h-[120px] font-mono text-sm"
                        {...field}
                      />
                    </FormControl>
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
