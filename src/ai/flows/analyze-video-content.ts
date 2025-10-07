'use server';

/**
 * @fileOverview Analyzes YouTube video content to extract key metrics by analyzing its text metadata.
 *
 * - analyzeVideoContent - A function that handles the video content analysis process.
 * - AnalyzeVideoContentInput - The input type for the analyzeVideoContent function.
 * - AnalyzeVideoContentOutput - The return type for the analyzeVideoContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SongSchema = z.object({
  title: z.string().describe("The title of the song."),
  artist: z.string().optional().describe("The artist who performed the song, if identifiable."),
  genre: z.enum(['Hymn', 'Contemporary', 'Gospel']).describe("The genre of the song."),
  bpm: z.number().optional().describe("The estimated Beats Per Minute (BPM) of the song."),
  keyThemes: z.array(z.string()).describe("A list of key lyrical or theological themes in the song."),
  adorationRevelation: z.enum(['Adoration', 'Revelation', 'Both']).describe("Classification of the song's lyrical direction. 'Adoration' means sung TO God. 'Revelation' means sung ABOUT God to others."),
});

const ServiceSegmentSchema = z.object({
    segmentName: z.string().describe('The name of the segment (e.g., "Worship," "Sermon," "Announcements").'),
    startTime: z.string().describe('The start time of the segment in HH:MM:SS format.'),
    endTime: z.string().describe('The end time of the segment in HH:MM:SS format.'),
    leader: z.string().optional().describe("The name of the person leading this segment, if identifiable.")
});


const AnalyzeVideoContentInputSchema = z.object({
  videoId: z.string().describe('The ID of the YouTube video to analyze.'),
  videoTitle: z.string().describe('The title of the YouTube video.'),
  videoDescription: z.string().describe('The description of the YouTube video.'),
});
export type AnalyzeVideoContentInput = z.infer<typeof AnalyzeVideoContentInputSchema>;

const AnalyzeVideoContentOutputSchema = z.object({
  sermonTheme: z.string().describe('A single keyword/phrase identifying the main sermon or service topic.'),
  songStyleClassification: z.enum(['Traditional', 'Contemporary', 'Hybrid']).describe('Categorization of the overall song style of the service.'),
  keySongHymnList: z.array(SongSchema).describe('A list of the key songs used, with detailed analysis for each.'),
  serviceSegments: z.array(ServiceSegmentSchema).describe("An array of identified service segments with their timings and leaders."),
});
export type AnalyzeVideoContentOutput = z.infer<typeof AnalyzeVideoContentOutputSchema>;


export async function analyzeVideoContent(input: AnalyzeVideoContentInput): Promise<AnalyzeVideoContentOutput> {
  return analyzeVideoContentFlow(input);
}

const analyzeVideoContentPrompt = ai.definePrompt({
  name: 'analyzeVideoContentPrompt',
  input: {schema: AnalyzeVideoContentInputSchema},
  output: {schema: AnalyzeVideoContentOutputSchema},
  prompt: `You are an AI expert in analyzing church service content from YouTube video metadata.

Your task is to analyze the provided video title and description to extract key information about the service structure, songs, and sermon.

Video Title: {{{videoTitle}}}
Video Description:
{{{videoDescription}}}


Instructions:
1.  **Identify Service Segments**: Look for timestamps or chapters in the description to identify distinct parts of the service like 'Opening Prayer', 'Worship', 'Sermon', 'Announcements', 'Closing Song'. Determine the start and end time for each segment. Also, identify the leader for each segment if possible (e.g., pastor's name, worship leader's name from the text). If no segments are listed, return an empty array for serviceSegments.
2.  **Analyze Songs**: From the description or title, identify a list of songs performed. For each song, identify its title and artist. Classify its genre, estimate its BPM, determine its key themes, and classify its lyrical direction as 'Adoration' (to God) or 'Revelation' (about God).
3.  **Determine Sermon Theme**: Analyze the title and description to identify the main topic or theme. This should be a concise phrase (e.g., "Living with Purpose," "The Power of Forgiveness").
4.  **Classify Song Style**: Based on the songs you identified, classify the overall style of the service's music as "Traditional" (mostly hymns), "Contemporary" (mostly modern worship songs), or "Hybrid" (a mix of both).

Return a valid JSON object with the extracted information.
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
