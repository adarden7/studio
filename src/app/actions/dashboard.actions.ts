
'use server';

import type { AnalyzedVideo, RawVideo, Channel, SelectableVideo, VideoFilters } from '@/lib/types';
import { analyzeVideoContent } from '@/ai/flows/analyze-video-content';
import { findChannelWebsite } from '@/ai/flows/find-channel-website';
import { analyzeServiceSegments } from '@/ai/flows/analyze-service-segments';
import { analyzeThematicCoherence } from '@/ai/flows/analyze-thematic-coherence';
import { analyzeValueAlignment } from '@/ai/flows/analyze-value-alignment';

const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3';

export async function validateApiKey(apiKey: string): Promise<{isValid: boolean, message?: string}> {
  if (!apiKey) {
    return { isValid: false, message: 'API key is missing.' };
  }
  try {
    // Check against a known valid channel ID (GoogleDevelopers) to test the key.
    const response = await fetch(`${YOUTUBE_API_URL}/channels?part=snippet&id=UC_x5XG1OV2P6uZZ5FSM9Ttw&key=${apiKey}`);
    const data = await response.json();

    if (response.status === 200 && data.items) {
      return { isValid: true };
    }
    
    if (data.error) {
      let message = data.error.message || 'Invalid API Key.';
      if (data.error.code === 403 || data.error.status === 'PERMISSION_DENIED') {
          message = 'API key is valid, but is restricted. Please ensure it can be used from this website and that the YouTube Data API v3 is enabled.';
      } else if (data.error.message.includes('API key not valid')) {
          message = 'The provided API key is not valid. Please check the key and try again.';
      }
      return { isValid: false, message: message };
    }

    return { isValid: false, message: 'Could not validate API key. The key might be invalid or restricted.' };
  } catch (error) {
    console.error("API key validation error:", error);
    return { isValid: false, message: 'An unexpected error occurred during validation.' };
  }
}

export async function searchForChannels(query: string, apiKey: string): Promise<Channel[]> {
    if (!query) return [];

    const response = await fetch(`${YOUTUBE_API_URL}/search?part=snippet&q=${query}&type=channel&maxResults=5&key=${apiKey}`);
    const data = await response.json();

    if (!data.items) {
        console.error('YouTube API error:', data.error);
        return [];
    }
    
    return data.items.map((item: any) => ({
      id: item.id.channelId,
      name: item.snippet.title,
      avatarUrl: item.snippet.thumbnails.default.url,
    }));
}


async function getChannelDetails(channelId: string, apiKey: string): Promise<Channel> {
  const response = await fetch(`${YOUTUBE_API_URL}/channels?part=snippet,brandingSettings&id=${channelId}&key=${apiKey}`);
  const data = await response.json();
  if (data.items && data.items.length > 0) {
    const item = data.items[0];
    const snippet = item.snippet;
    const branding = item.brandingSettings;
    
    const websiteAnalysis = await findChannelWebsite({
        title: snippet.title,
        description: snippet.description,
        unsubscribedTrailer: branding?.channel?.unsubscribedTrailer,
    });


    return {
      id: channelId,
      name: snippet.title,
      avatarUrl: snippet.thumbnails.default.url,
      websiteUrl: websiteAnalysis.website,
    };
  }
  throw new Error(`Could not fetch details for channel ${channelId}`);
}


export async function getVideosForSelection(channelIds: string[], apiKey: string, filters: VideoFilters): Promise<SelectableVideo[]> {
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const publishedAfter = threeMonthsAgo.toISOString();

  const videoIdPromises = channelIds.map(async (channelId) => {
    let url = `${YOUTUBE_API_URL}/search?part=id&channelId=${channelId}&order=date&type=video&maxResults=50&publishedAfter=${publishedAfter}&key=${apiKey}`;
    if (filters.eventType && filters.eventType !== 'any') {
      url += `&eventType=${filters.eventType}`;
    }
   
    const searchResponse = await fetch(url);
    const searchData = await searchResponse.json();
    return searchData.items ? searchData.items.map((item: any) => item.id.videoId) : [];
  });
  
  const videoIdArrays = await Promise.all(videoIdPromises);
  const allVideoIds = videoIdArrays.flat();

  if (allVideoIds.length === 0) return [];
  
  const allVideos = await getVideosDetails(allVideoIds, apiKey);

  const channelDetailsMap = new Map<string, Channel>();
  // Use a Set to get unique channel IDs from the fetched videos
  const uniqueChannelIds = [...new Set(allVideos.map(v => v.channelId))];
  
  const channelDetailsPromises = uniqueChannelIds.map(id => getChannelDetails(id, apiKey));
  const channelDetailsArray = await Promise.all(channelDetailsPromises);
  channelDetailsArray.forEach(ch => channelDetailsMap.set(ch.id, ch));
  
  const selectableVideos = allVideos.map(video => {
    const channel = channelDetailsMap.get(video.channelId);
    if (!channel) return null;
    return {
      id: video.id,
      title: video.title,
      uploadDate: video.uploadDate,
      channel,
    }
  }).filter(Boolean) as SelectableVideo[];

  selectableVideos.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());

  return selectableVideos;
}


async function getVideosDetails(videoIds: string[], apiKey: string): Promise<RawVideo[]> {
    if (videoIds.length === 0) return [];
    const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${apiKey}`);
    const videoData = await videoResponse.json();
    
    if (!videoData.items) return [];

    return videoData.items.map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      viewCount: parseInt(item.statistics?.viewCount, 10) || 0,
      commentCount: parseInt(item.statistics?.commentCount, 10) || 0,
      uploadDate: item.snippet.publishedAt,
      duration: item.contentDetails?.duration,
      channelId: item.snippet.channelId,
    }));
}


export async function getAnalysisData(videoIds: string[], apiKey: string): Promise<AnalyzedVideo[]> {
  if (!apiKey) {
    console.error('YouTube API key is not configured.');
    return [];
  }

  if (!videoIds || videoIds.length === 0) {
    return [];
  }
  
  try {
    const allVideos = await getVideosDetails(videoIds, apiKey);
    if (!allVideos || allVideos.length === 0) return [];
    
    const allChannelIds = [...new Set(allVideos.map(v => v.channelId))];
    
    const channelDetailsMap = new Map<string, Channel>();
    const channelDetailsPromises = allChannelIds.map(id => getChannelDetails(id, apiKey));
    const channelDetailsArray = await Promise.all(channelDetailsPromises);
    channelDetailsArray.forEach(ch => channelDetailsMap.set(ch.id, ch));

    const analysisPromises = allVideos.map(async (video) => {
      const channel = channelDetailsMap.get(video.channelId);
      if (!channel) return null;

      try {
        const [contentAnalysis, segmentAnalysis, valueAlignment] = await Promise.all([
          analyzeVideoContent({ title: video.title, description: video.description }),
          analyzeServiceSegments({ videoDescription: video.description, videoDuration: video.duration || '' }),
          analyzeValueAlignment({ videoDescription: video.description }),
        ]);
        
        const coherenceAnalysis = await analyzeThematicCoherence({ sermonTheme: contentAnalysis.thematicConsistency, songList: contentAnalysis.keySongHymnList });
        
        const uploadDate = new Date(video.uploadDate);
        const daysSinceUpload = Math.floor((new Date().getTime() - uploadDate.getTime()) / (1000 * 3600 * 24));
        
        return {
          ...video,
          ...contentAnalysis,
          ...segmentAnalysis,
          ...valueAlignment,
          ...coherenceAnalysis,
          channel,
          daysSinceUpload,
        };
      } catch (aiError) {
        console.error(`AI analysis failed for video ${video.id}:`, aiError);
        return null; // Skip this video if AI analysis fails
      }
    });
    
    const results = await Promise.all(analysisPromises);
    return results.filter(Boolean) as AnalyzedVideo[];
  } catch (error) {
    console.error("Error fetching or analyzing YouTube data:", error);
    return [];
  }
}
