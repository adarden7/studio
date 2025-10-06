
'use server';

import type { AnalyzedVideo, RawVideo, Channel, SelectableVideo, VideoFilters } from '@/lib/types';
import { analyzeVideoContent } from '@/ai/flows/analyze-video-content';
import { findChannelWebsite } from '@/ai/flows/find-channel-website';
import { analyzeServiceSegments } from '@/ai/flows/analyze-service-segments';
import { analyzeThematicCoherence } from '@/ai/flows/analyze-thematic-coherence';
import { analyzeValueAlignment } from '@/ai/flows/analyze-value-alignment';
import { parse } from 'tinyduration';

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

  const videoPromises = channelIds.map(async (channelId) => {
    let url = `${YOUTUBE_API_URL}/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=50&publishedAfter=${publishedAfter}&key=${apiKey}`;
    if (filters.eventType && filters.eventType !== 'any') {
      url += `&eventType=${filters.eventType}`;
    }
    if (filters.videoDuration && filters.videoDuration !== 'any') {
      const durationFilter = filters.videoDuration === 'veryLong' ? 'long' : filters.videoDuration;
      url += `&videoDuration=${durationFilter}`;
    }

    const searchResponse = await fetch(url);
    const searchData = await searchResponse.json();

    if (!searchData.items) return [];

    const videoIds = searchData.items.map((item:any) => item.id.videoId).join(',');
    if (!videoIds) return [];

    const detailsResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=contentDetails&id=${videoIds}&key=${apiKey}`);
    const detailsData = await detailsResponse.json();

    let finalItems = searchData.items;

    if (filters.videoDuration === 'veryLong') {
      const longVideoIds = new Set();
      detailsData.items?.forEach((item: any) => {
          if (item.contentDetails?.duration) {
            try {
                const durationObj = parse(item.contentDetails.duration);
                const totalSeconds = (durationObj.hours || 0) * 3600 + (durationObj.minutes || 0) * 60 + (durationObj.seconds || 0);
                if (totalSeconds > 3600) {
                    longVideoIds.add(item.id);
                }
            } catch (e) {
                console.warn(`Could not parse duration ${item.contentDetails.duration}`);
            }
          }
      });
      finalItems = searchData.items.filter((item: any) => longVideoIds.has(item.id.videoId));
    }


    const channel = await getChannelDetails(channelId, apiKey);

    return finalItems.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      uploadDate: item.snippet.publishedAt,
      channel,
    }));
  });
  
  const results = await Promise.all(videoPromises);
  const allVideos = results.flat();
  allVideos.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  return allVideos;
}


async function getVideosDetails(videoIds: string[], apiKey: string): Promise<RawVideo[]> {
    const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${apiKey}`);
    const videoData = await videoResponse.json();
    
    return videoData.items?.map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      uploadDate: item.snippet.publishedAt,
      viewCount: parseInt(item.statistics?.viewCount, 10) || 0,
      commentCount: parseInt(item.statistics?.commentCount, 10) || 0,
      duration: item.contentDetails?.duration,
      channelId: item.snippet.channelId,
    })) || [];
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

    const analysisPromises = allVideos.map(video => {
      const channel = channelDetailsMap.get(video.channelId);
      if (!channel) return Promise.resolve(null);

      return Promise.all([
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
    });
    
    const results = await Promise.all(analysisPromises);
    return results.filter(Boolean) as AnalyzedVideo[];

  } catch (error) {
    console.error("Error fetching or analyzing YouTube data:", error);
    return [];
  }
}

    