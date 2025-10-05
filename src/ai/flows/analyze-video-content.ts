'use server';

/**
 * @fileOverview Analyzes YouTube video content to extract key metrics.
 *
 * - analyzeVideoContent - A function that handles the video content analysis process.
 * - AnalyzeVideoContentInput - The input type for the analyzeVideoContent function.
 * - AnalyzeVideoContentOutput - The return type for the analyzeVideoContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeVideoContentInputSchema = z.object({
  title: z.string().describe('The title of the YouTube video.'),
  description: z.string().describe('The description of the YouTube video.'),
});
export type AnalyzeVideoContentInput = z.infer<typeof AnalyzeVideoContentInputSchema>;

const AnalyzeVideoContentOutputSchema = z.object({
  thematicConsistency: z.string().describe('A single keyword/phrase identifying the main sermon or service topic.'),
  estimatedNumberOfSongs: z.number().describe('A count of the distinct songs/hymns mentioned or implied.'),
  songStyleClassification: z.enum(['Traditional', 'Contemporary', 'Hybrid']).describe('Categorization of the song style.'),
  keySongHymnList: z.array(z.string()).max(3).describe('A list of the 3 most likely key songs used.'),
});
export type AnalyzeVideoContentOutput = z.infer<typeof AnalyzeVideoContentOutputSchema>;

export async function analyzeVideoContent(input: AnalyzeVideoContentInput): Promise<AnalyzeVideoContentOutput> {
  return analyzeVideoContentFlow(input);
}

const analyzeVideoContentPrompt = ai.definePrompt({
  name: 'analyzeVideoContentPrompt',
  input: {schema: AnalyzeVideoContentInputSchema},
  output: {schema: AnalyzeVideoContentOutputSchema},
  prompt: `You are an AI expert in analyzing church service content on YouTube.

Analyze the provided video title and description to extract key metrics about the service.

Title: {{{title}}}
Description: {{{description}}}

Provide the following information:

- Thematic Consistency: A single keyword/phrase identifying the main sermon or service topic (e.g., \"Faith,\" \"Community,\" \"Easter\").
- Estimated Number of Songs: A count of the distinct songs/hymns mentioned or implied (e.g., 4).
- Song Style Classification: Categorization as \"Traditional,\" \"Contemporary,\" or \"Hybrid.\"
- Key Song/Hymn List: A list of the 3 most likely key songs used.

Ensure your response is accurate and well-formatted. Return a valid JSON object.  Do not include any other text.
`,
});

const analyzeVideoContentFlow = ai.defineFlow(
  {
    name: 'analyzeVideoContentFlow',
    inputSchema: AnalyzeVideoContentInputSchema,
    outputSchema: AnalyzeVideoContentOutputSchema,
  },
  async input => {
    const {output} = await analyzeVideoContentPrompt(input);
    return output!;
  }
);
