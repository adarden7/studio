'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';

const formSchema = z.object({
  channelIds: z.string()
    .min(1, 'Please enter at least one channel ID.')
    .refine(value => {
      const ids = value.split('\n').filter(id => id.trim() !== '');
      return ids.length >= 2 && ids.length <= 5;
    }, 'Please enter between 2 and 5 channel IDs, each on a new line.'),
});

// Example IDs to help users
const exampleIds = "UC1\nUC2\nUC3";

type ChannelFormProps = {
  onSave: (channelIds: string[]) => void;
  isUpdating: boolean;
};

export function ChannelForm({ onSave, isUpdating }: ChannelFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      channelIds: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const ids = values.channelIds.split('\n').map(id => id.trim()).filter(id => id.length > 0);
    onSave(ids);
  }

  return (
    <div className="mx-auto max-w-xl animate-in fade-in-50 duration-500">
      <Card className="bg-card/80 border-dashed">
        <CardHeader>
          <CardTitle>Set Up Your Dashboard</CardTitle>
          <CardDescription>
            Enter 2 to 5 YouTube Channel IDs to begin your analysis. Place each ID on a new line.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="channelIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube Channel IDs</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={exampleIds}
                        className="min-h-[120px] font-mono text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Demo Mode</AlertTitle>
                <AlertDescription>
                  Please use the pre-filled example IDs for this demonstration: UC1, UC2, UC3.
                </AlertDescription>
              </Alert>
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
