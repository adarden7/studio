'use server';

/**
 * @fileOverview Extracts the official website from a YouTube channel's details.
 *
 * - findChannelWebsite - A function that handles the website extraction process.
 * - FindChannelWebsiteInput - The input type for the findChannelWebsite function.
 * - FindChannelWebsiteOutput - The return type for the findChannelWebsite function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FindChannelWebsiteInputSchema = z.object({
  title: z.string().describe("The title of the YouTube channel."),
  description: z.string().optional().describe("The description of the YouTube channel."),
  unsubscribedTrailer: z.string().optional().describe("A featured video for unsubscribed viewers."),
});
export type FindChannelWebsiteInput = z.infer<typeof FindChannelWebsiteInputSchema>;

const FindChannelWebsiteOutputSchema = z.object({
  website: z.string().optional().describe("The official website URL of the organization. Should be a valid URL. If not found, this should be undefined."),
});
export type FindChannelWebsiteOutput = z.infer<typeof FindChannelWebsiteOutputSchema>;

export async function findChannelWebsite(input: FindChannelWebsiteInput): Promise<FindChannelWebsiteOutput> {
  return findChannelWebsiteFlow(input);
}

const findChannelWebsitePrompt = ai.definePrompt({
  name: 'findChannelWebsitePrompt',
  input: {schema: FindChannelWebsiteInputSchema},
  output: {schema: FindChannelWebsiteOutputSchema},
  prompt: `You are an AI assistant that extracts the official website from a YouTube channel's information.

Analyze the provided channel title, description, and any other available metadata to find the main website for the organization.

The website should be the top-level domain (e.g., "elevationchurch.org"), not a social media link or a sub-page.

If no official website can be clearly identified, leave the website field blank.

Channel Title: {{{title}}}
Channel Description:
{{{description}}}

Unsubscribed Trailer: {{{unsubscribedTrailer}}}

Return only the website URL.
`,
});

const findChannelWebsiteFlow = ai.defineFlow(
  {
    name: 'findChannelWebsiteFlow',
    inputSchema: FindChannelWebsiteInputSchema,
    outputSchema: FindChannelWebsiteOutputSchema,
  },
  async input => {
    const {output} = await findChannelWebsitePrompt(input);
    return output!;
  }
);
