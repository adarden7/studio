
'use server';

import type { AnalyzedVideo, RawVideo, Channel } from '@/lib/types';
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

async function getChannelIdByHandle(handle: string, apiKey: string): Promise<string | null> {
    try {
        const handleQuery = handle.startsWith('@') ? handle.substring(1) : handle;
        
        // The API's `forHandle` parameter is the most reliable way to resolve a handle.
        const handleResponse = await fetch(`${YOUTUBE_API_URL}/channels?part=id&forHandle=${handleQuery}&key=${apiKey}`);
        const handleData = await handleResponse.json();
        if (handleData.items && handleData.items.length > 0) {
            return handleData.items[0].id;
        }

        // If not found by handle, it might be an ID already. This is a fallback.
        // A direct ID lookup is more efficient than searching.
        const idResponse = await fetch(`${YOUTUBE_API_URL}/channels?part=id&id=${handleQuery}&key=${apiKey}`);
        const idData = await idResponse.json();
        if (idData.items && idData.items.length > 0) {
            return idData.items[0].id;
        }
        
        return null;
    } catch (error) {
        console.error(`Error resolving channel handle/ID ${handle}:`, error);
        return null;
    }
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

export async function getVideosByChannelIds(rawChannelIds: string[], apiKey: string): Promise<string[]> {
    if (!apiKey) {
        console.error('YouTube API key is not configured.');
        return [];
    }
    if (!rawChannelIds || rawChannelIds.length === 0) {
        return [];
    }

    // Resolve all raw IDs/handles to their proper 'UC...' prefixed ID.
    const resolvedIdPromises = rawChannelIds.map(id => getChannelIdByHandle(id, apiKey));
    const resolvedIds = (await Promise.all(resolvedIdPromises)).filter(Boolean) as string[];

    if (resolvedIds.length === 0) {
        console.warn("Could not resolve any of the provided channel IDs/handles.");
        return [];
    }

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    try {
        const videoIdPromises = resolvedIds.map(async (channelId) => {
            const response = await fetch(`${YOUTUBE_API_URL}/search?key=${apiKey}&channelId=${channelId}&part=id&order=date&maxResults=50&type=video&publishedAfter=${threeMonthsAgo.toISOString()}`);
            const data = await response.json();
            return data.items ? data.items.map((item: any) => item.id.videoId) : [];
        });

        const videoIdArrays = await Promise.all(videoIdPromises);
        const allVideoIds = videoIdArrays.flat();
        return [...new Set(allVideoIds)];
    } catch (error) {
        console.error("Error fetching video IDs by channel:", error);
        return [];
    }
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
