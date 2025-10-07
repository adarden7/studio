'use server';

/**
 * @fileOverview Analyzes the thematic coherence between a sermon theme and a list of songs.
 *
 * - analyzeThematicCoherence - A function that handles the coherence analysis process.
 * - AnalyzeThematicCoherenceInput - The input type for the analyzeThematicCoherence function.
 * - AnalyzeThematicCoherenceOutput - The return type for the analyzeThematicCoherence function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeThematicCoherenceInputSchema = z.object({
  sermonTheme: z.string().describe('The main theme or topic of the sermon.'),
  songList: z.array(z.string()).describe('A list of songs performed during the service.'),
});
export type AnalyzeThematicCoherenceInput = z.infer<typeof AnalyzeThematicCoherenceInputSchema>;

const AnalyzeThematicCoherenceOutputSchema = z.object({
  coherenceScore: z.number().min(0).max(100).describe('A score from 0 to 100 indicating how well the songs align with the sermon theme. 100 is perfect alignment.'),
});
export type AnalyzeThematicCoherenceOutput = z.infer<typeof AnalyzeThematicCoherenceOutputSchema>;


export async function analyzeThematicCoherence(input: AnalyzeThematicCoherenceInput): Promise<AnalyzeThematicCoherenceOutput> {
  // Return early if there's no theme or songs to analyze.
  if (!input.sermonTheme || !input.songList || input.songList.length === 0) {
    return { coherenceScore: 0 };
  }
  return analyzeThematicCoherenceFlow(input);
}


const prompt = ai.definePrompt({
  name: 'analyzeThematicCoherencePrompt',
  input: {schema: AnalyzeThematicCoherenceInputSchema},
  output: {schema: AnalyzeThematicCoherenceOutputSchema},
  prompt: `You are an AI expert in worship theology and music theory.

Your task is to evaluate how well a list of worship songs aligns with a given sermon theme.

Consider the lyrical content, mood, and common theological interpretations of the songs in relation to the sermon topic.

- Sermon Theme: {{{sermonTheme}}}
- Song List: {{{songList}}}

Based on this, provide a "coherence score" from 0 to 100.
- A score of 100 means the songs are a perfect thematic match for the sermon.
- A score of 50 means there is a loose or indirect connection.
- A score of 0 means there is no discernible connection between the songs and the sermon theme.

Return only the JSON object with the coherenceScore.
`,
});

const analyzeThematicCoherenceFlow = ai.defineFlow(
  {
    name: 'analyzeThematicCoherenceFlow',
    inputSchema: AnalyzeThematicCoherenceInputSchema,
    outputSchema: AnalyzeThematicCoherenceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
