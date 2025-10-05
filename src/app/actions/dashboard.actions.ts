'use server';

import { MOCK_ANALYSIS_DATA } from '@/lib/mock-data';
import type { AnalyzedVideo } from '@/lib/types';
import { analyzeVideoContent } from '@/ai/flows/analyze-video-content';

export async function getAnalysisData(channelIds: string[]): Promise<AnalyzedVideo[]> {
  // Simulate network delay to mimic a real API call
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  if (!channelIds || channelIds.length === 0) {
    return [];
  }
  
  // In a real application, this is where you would securely call the YouTube API 
  // and the Gemini AI API, using the provided channelIds.
  // For this demo, we filter our mock data to simulate the response.
  const filteredData = MOCK_ANALYSIS_DATA.filter(video => channelIds.includes(video.channel.id));

  const analysisPromises = filteredData.map(video => 
    analyzeVideoContent({ title: video.title, description: video.description })
      .then(analysis => ({ ...video, ...analysis }))
  );
  
  const analyzedData = await Promise.all(analysisPromises);
  
  return analyzedData;
}
