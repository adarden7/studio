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

const SongSchema = z.object({
  title: z.string().describe("The title of the song."),
  genre: z.enum(['Hymn', 'Contemporary', 'Gospel']).describe("The genre of the song."),
  bpm: z.number().describe("The Beats Per Minute (BPM) of the song, as a measure of intensity."),
  theologicalConsistency: z.enum(['High', 'Medium', 'Low']).describe("How consistent the song's theology is with mainstream Christian doctrine."),
  keyThemes: z.array(z.string()).describe("A list of key lyrical or theological themes in the song."),
  adorationRevelation: z.enum(['Adoration', 'Revelation', 'Both']).describe("Classification of the song's lyrical direction. 'Adoration' means sung TO God (typical of CCM). 'Revelation' means sung ABOUT God to others (typical of hymns). 'Both' means it contains elements of both."),
});

const AnalyzeVideoContentInputSchema = z.object({
  title: z.string().describe('The title of the YouTube video.'),
  description: z.string().describe('The description of the YouTube video.'),
});
export type AnalyzeVideoContentInput = z.infer<typeof AnalyzeVideoContentInputSchema>;

const AnalyzeVideoContentOutputSchema = z.object({
  thematicConsistency: z.string().describe('A single keyword/phrase identifying the main sermon or service topic.'),
  estimatedNumberOfSongs: z.number().describe('A count of the distinct songs/hymns mentioned or implied.'),
  songStyleClassification: z.enum(['Traditional', 'Contemporary', 'Hybrid']).describe('Categorization of the song style.'),
  keySongHymnList: z.array(SongSchema).max(5).describe('A list of the key songs used, with detailed analysis for each.'),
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
- Key Song/Hymn List: A list of the key songs used, including for each song: its genre, estimated BPM, theological consistency, key themes, and the 'adorationRevelation' classification. For 'adorationRevelation', determine if the song is lyrically directed TO God (Adoration), ABOUT God to the congregation (Revelation), or Both.

Ensure your response is accurate and well-formatted. Return a valid JSON object. Do not include any other text.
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
