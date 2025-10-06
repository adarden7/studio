'use server';

/**
 * @fileOverview Analyzes a YouTube video description for service segments and their durations.
 *
 * - analyzeServiceSegments - A function that handles the service segment analysis process.
 * - AnalyzeServiceSegmentsInput - The input type for the analyzeServiceSegments function.
 * - AnalyzeServiceSegmentsOutput - The return type for the analyzeServiceSegments function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ServiceSegmentSchema = z.object({
  segmentName: z.string().describe('The name of the segment (e.g., "Worship," "Sermon," "Opening Prayer").'),
  durationInMinutes: z.number().describe('The estimated duration of the segment in minutes.'),
});

const AnalyzeServiceSegmentsInputSchema = z.object({
  videoDescription: z.string().describe('The full description of the YouTube video, which may contain timestamps.'),
  videoDuration: z.string().describe('The total duration of the video in ISO 8601 format (e.g., "PT1H30M20S").'),
});
export type AnalyzeServiceSegmentsInput = z.infer<typeof AnalyzeServiceSegmentsInputSchema>;

const AnalyzeServiceSegmentsOutputSchema = z.object({
  segments: z.array(ServiceSegmentSchema).describe('An array of identified service segments and their estimated durations.'),
});
export type AnalyzeServiceSegmentsOutput = z.infer<typeof AnalyzeServiceSegmentsOutputSchema>;


export async function analyzeServiceSegments(input: AnalyzeServiceSegmentsInput): Promise<AnalyzeServiceSegmentsOutput> {
  // Return early if description is empty to avoid unnecessary AI calls.
  if (!input.videoDescription?.trim()) {
    return { segments: [] };
  }
  return analyzeServiceSegmentsFlow(input);
}


const analyzeServiceSegmentsPrompt = ai.definePrompt({
  name: 'analyzeServiceSegmentsPrompt',
  input: {schema: AnalyzeServiceSegmentsInputSchema},
  output: {schema: AnalyzeServiceSegmentsOutputSchema},
  prompt: `You are an AI expert in analyzing the structure of church services from YouTube video descriptions.

Your task is to identify distinct segments of a church service based on timestamps provided in the video description.

Analyze the video description below. Look for patterns like "(0:00) Welcome", "(5:30) Worship", "(25:10) Sermon" to identify segments.

Calculate the duration of each segment by finding the difference between its start time and the start time of the next segment. If a segment is the last one, its duration is the remainder of the video's total duration.

The total video duration is: {{{videoDuration}}}

Video Description:
{{{videoDescription}}}

Return a list of segments with their names and estimated durations in minutes. If no timestamps or segments are found, return an empty list.
`,
});

const analyzeServiceSegmentsFlow = ai.defineFlow(
  {
    name: 'analyzeServiceSegmentsFlow',
    inputSchema: AnalyzeServiceSegmentsInputSchema,
    outputSchema: AnalyzeServiceSegmentsOutputSchema,
  },
  async input => {
    const {output} = await analyzeServiceSegmentsPrompt(input);
    return output!;
  }
);
