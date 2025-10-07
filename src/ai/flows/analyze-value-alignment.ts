'use server';

/**
 * @fileOverview Analyzes service elements for alignment with a church's core values.
 *
 * - analyzeValueAlignment - A function that handles the value alignment analysis.
 * - AnalyzeValueAlignmentInput - The input type for the analyzeValueAlignment function.
 * - AnalyzeValueAlignmentOutput - The return type for the analyzeValueAlignment function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CORE_VALUES = [
    "Every Person Counts (spiritual gifts)",
    "Worship Is Serving",
    "We Belong Together (relationships)",
    "Keep It Simple",
    "Rest Is Refreshing (Selah Sabbath)",
];

const AnalyzeValueAlignmentInputSchema = z.object({
  videoDescription: z.string().describe("The full description of the YouTube video, which may contain details about the service, announcements, and other elements."),
});
export type AnalyzeValueAlignmentInput = z.infer<typeof AnalyzeValueAlignmentInputSchema>;

const AnalyzeValueAlignmentOutputSchema = z.object({
  alignmentRating: z.enum(['Low', 'Medium', 'High']).describe("A qualitative rating of how well the service elements align with the church's core values."),
  supportingEvidence: z.string().describe("A brief explanation for the rating, citing specific evidence from the video description if available."),
});
export type AnalyzeValueAlignmentOutput = z.infer<typeof AnalyzeValueAlignmentOutputSchema>;


export async function analyzeValueAlignment(input: AnalyzeValueAlignmentInput): Promise<AnalyzeValueAlignmentOutput> {
  if (!input.videoDescription || !input.videoDescription.trim()) {
    return { alignmentRating: 'Low', supportingEvidence: 'No description provided to analyze.' };
  }
  return analyzeValueAlignmentFlow(input);
}


const prompt = ai.definePrompt({
  name: 'analyzeValueAlignmentPrompt',
  input: {schema: AnalyzeValueAlignmentInputSchema},
  output: {schema: AnalyzeValueAlignmentOutputSchema},
  prompt: `You are an AI assistant analyzing a church service's alignment with its core values.

The church's core values are:
- Every Person Counts (spiritual gifts)
- Worship Is Serving
- We Belong Together (relationships, community announcements)
- Keep It Simple
- Rest Is Refreshing (Selah Sabbath)

Analyze the video description below. Look for mentions of mid-service programming, community announcements, exhortations, or other elements that reflect these values.

Video Description:
{{{videoDescription}}}

Based on your analysis, provide a qualitative rating (Low, Medium, or High) for the service's alignment with these core values, and provide brief supporting evidence. For example, if you see "Community Group sign-ups in the lobby", that aligns with "We Belong Together". If no evidence is found, rate as "Low".

Return only the JSON object.
`,
});

const analyzeValueAlignmentFlow = ai.defineFlow(
  {
    name: 'analyzeValueAlignmentFlow',
    inputSchema: AnalyzeValueAlignmentInputSchema,
    outputSchema: AnalyzeValueAlignmentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
