'use server';

/**
 * @fileOverview Identifies and lists the most likely key songs used in a service by searching the video description and the open internet.
 *
 * - suggestKeySongs - A function that suggests key songs used in a service.
 * - SuggestKeySongsInput - The input type for the suggestKeySongs function.
 * - SuggestKeySongsOutput - The return type for the suggestKeySongs function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestKeySongsInputSchema = z.object({
  videoTitle: z.string().describe('The title of the YouTube video.'),
  videoDescription: z.string().describe('The description of the YouTube video.'),
});
export type SuggestKeySongsInput = z.infer<typeof SuggestKeySongsInputSchema>;

const SuggestKeySongsOutputSchema = z.object({
  keySongs: z.array(z.string()).describe('A list of the 3 most likely key songs used in the service.'),
});
export type SuggestKeySongsOutput = z.infer<typeof SuggestKeySongsOutputSchema>;

export async function suggestKeySongs(input: SuggestKeySongsInput): Promise<SuggestKeySongsOutput> {
  return suggestKeySongsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestKeySongsPrompt',
  input: {schema: SuggestKeySongsInputSchema},
  output: {schema: SuggestKeySongsOutputSchema},
  prompt: `You are an AI assistant that identifies key songs used in church services based on video titles and descriptions.

  Analyze the following video title and description to identify the 3 most likely key songs used in the service.
  Return the songs as a list of strings.

  Video Title: {{{videoTitle}}}
  Video Description: {{{videoDescription}}}
  `,
});

const suggestKeySongsFlow = ai.defineFlow(
  {
    name: 'suggestKeySongsFlow',
    inputSchema: SuggestKeySongsInputSchema,
    outputSchema: SuggestKeySongsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
