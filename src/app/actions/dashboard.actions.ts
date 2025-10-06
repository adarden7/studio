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

export async function searchForChannels(query: string, apiKey: string): Promise<Channel[]> {
  if (!query) return [];
  try {
    const response = await fetch(`${YOUTUBE_API_URL}/search?part=snippet&q=${encodeURIComponent(query)}&type=channel&maxResults=10&key=${apiKey}`);
    const data = await response.json();
    if (data.items) {
      return data.items.map((item: any) => ({
        id: item.snippet.channelId,
        name: item.snippet.title,
        avatarUrl: item.snippet.thumbnails.default.url,
      }));
    }
    return [];
  } catch (error) {
    console.error("Channel search error:", error);
    return [];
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


async function getLatestVideosForChannel(channelId: string, apiKey: string, maxResults = 10): Promise<RawVideo[]> {
  // First, find the uploads playlist ID for the channel
  const channelResponse = await fetch(`${YOUTUBE_API_URL}/channels?part=contentDetails&id=${channelId}&key=${apiKey}`);
  const channelData = await channelResponse.json();
  if (!channelData.items || channelData.items.length === 0) {
    console.warn(`No channel data found for ${channelId}`);
    return [];
  }
  const uploadsPlaylistId = channelData.items[0].contentDetails?.relatedPlaylists?.uploads;

  if (!uploadsPlaylistId) {
    console.log(`No uploads playlist for ${channelId}, falling back to search.`);
    // Fallback for channels that might not have a public uploads playlist in contentDetails
    // by searching for their latest videos.
    const searchResponse = await fetch(`${YOUTUBE_API_URL}/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=${maxResults}&key=${apiKey}`);
    const searchData = await searchResponse.json();
    const videoIds = searchData.items?.map((item: any) => item.id.videoId).join(',');
    if (!videoIds) return [];
    return getVideosDetails(videoIds, apiKey);
  }

  // Then, get the latest videos from the uploads playlist
  const playlistResponse = await fetch(`${YOUTUBE_API_URL}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${apiKey}`);
  const playlistData = await playlistResponse.json();
  const videoIds = playlistData.items?.map((item: any) => item.snippet.resourceId.videoId).join(',');

  if (!videoIds) return [];

  return getVideosDetails(videoIds, apiKey);
}

async function getVideosDetails(videoIds: string, apiKey: string): Promise<RawVideo[]> {
    const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=snippet,statistics,contentDetails&id=${videoIds}&key=${apiKey}`);
    const videoData = await videoResponse.json();
    
    return videoData.items?.map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      uploadDate: item.snippet.publishedAt,
      viewCount: parseInt(item.statistics?.viewCount, 10) || 0,
      commentCount: parseInt(item.statistics?.commentCount, 10) || 0,
      duration: item.contentDetails?.duration,
    })) || [];
}


export async function getAnalysisData(channelIds: string[], apiKey: string): Promise<AnalyzedVideo[]> {
  if (!apiKey) {
    console.error('YouTube API key is not configured.');
    return [];
  }

  if (!channelIds || channelIds.length === 0) {
    return [];
  }
  
  try {
    const videoPromises = channelIds.map(async (id) => {
      try {
        const [channel, videos] = await Promise.all([
          getChannelDetails(id, apiKey),
          getLatestVideosForChannel(id, apiKey, 10)
        ]);

        if (!videos || videos.length === 0) {
          return [];
        }

        const analysisPromises = videos.map(video =>
          Promise.all([
            analyzeVideoContent({ title: video.title, description: video.description }),
            analyzeServiceSegments({ videoDescription: video.description, videoDuration: video.duration || '' }),
            analyzeValueAlignment({ videoDescription: video.description }),
          ]).then(([contentAnalysis, segmentAnalysis, valueAlignment]) =>
            analyzeThematicCoherence({ sermonTheme: contentAnalysis.thematicConsistency, songList: contentAnalysis.keySongHymnList })
            .then(coherenceAnalysis => {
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
            })
          )
        );
        return Promise.all(analysisPromises);
      } catch (error) {
        console.error(`Error processing channel ${id}:`, error);
        return []; // Return empty array for the failed channel
      }
    });

    const results = await Promise.all(videoPromises);
    return results.flat();

  } catch (error) {
    console.error("Error fetching or analyzing YouTube data:", error);
    // In case of a major error, return an empty array
    // to prevent the application from crashing.
    return [];
  }
}
