'use server';

import type { AnalyzedVideo, RawVideo, Channel } from '@/lib/types';
import { analyzeVideoContent } from '@/ai/flows/analyze-video-content';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3';

async function getChannelDetails(channelId: string): Promise<Channel> {
  if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YOUR_API_KEY_HERE') {
    console.error('YouTube API key is not configured. Please add it to your .env.local file.');
    throw new Error('YouTube API key is not configured.');
  }

  const response = await fetch(`${YOUTUBE_API_URL}/channels?part=snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`);
  const data = await response.json();
  if (data.items && data.items.length > 0) {
    const snippet = data.items[0].snippet;
    return {
      id: channelId,
      name: snippet.title,
      avatarUrl: snippet.thumbnails.default.url,
    };
  }
  throw new Error(`Could not fetch details for channel ${channelId}`);
}


async function getLatestVideosForChannel(channelId: string, maxResults = 10): Promise<RawVideo[]> {
  if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YOUR_API_KEY_HERE') {
    throw new Error('YouTube API key is not configured.');
  }
  
  // First, find the uploads playlist ID for the channel
  const channelResponse = await fetch(`${YOUTUBE_API_URL}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`);
  const channelData = await channelResponse.json();
  if (!channelData.items || channelData.items.length === 0) {
    return [];
  }
  const uploadsPlaylistId = channelData.items[0].contentDetails?.relatedPlaylists?.uploads;

  if (!uploadsPlaylistId) {
    // Fallback for channels that might not have a public uploads playlist in contentDetails
    // by searching for their latest videos. This is less reliable.
    const searchResponse = await fetch(`${YOUTUBE_API_URL}/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`);
    const searchData = await searchResponse.json();
    const videoIds = searchData.items?.map((item: any) => item.id.videoId).join(',');
    if (!videoIds) return [];
    return getVideosDetails(videoIds);
  }

  // Then, get the latest videos from the uploads playlist
  const playlistResponse = await fetch(`${YOUTUBE_API_URL}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`);
  const playlistData = await playlistResponse.json();
  const videoIds = playlistData.items?.map((item: any) => item.snippet.resourceId.videoId).join(',');

  if (!videoIds) return [];

  return getVideosDetails(videoIds);
}

async function getVideosDetails(videoIds: string): Promise<RawVideo[]> {
    const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=snippet,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`);
    const videoData = await videoResponse.json();
    
    return videoData.items?.map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      uploadDate: item.snippet.publishedAt,
      viewCount: parseInt(item.statistics.viewCount, 10) || 0,
      commentCount: parseInt(item.statistics.commentCount, 10) || 0,
    })) || [];
}


export async function getAnalysisData(channelIds: string[]): Promise<AnalyzedVideo[]> {
  if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YOUR_API_KEY_HERE') {
    console.error('YouTube API key is not configured in .env.local');
    // Return empty array to avoid breaking the UI
    return [];
  }

  if (!channelIds || channelIds.length === 0) {
    return [];
  }
  
  try {
    const videoPromises = channelIds.map(async (id) => {
      const [channel, videos] = await Promise.all([
        getChannelDetails(id),
        getLatestVideosForChannel(id, 10)
      ]);

      const analysisPromises = videos.map(video =>
        analyzeVideoContent({ title: video.title, description: video.description })
          .then(analysis => {
            const uploadDate = new Date(video.uploadDate);
            const daysSinceUpload = Math.floor((new Date().getTime() - uploadDate.getTime()) / (1000 * 3600 * 24));
            
            return {
              ...video,
              ...analysis,
              channel,
              daysSinceUpload,
            };
          })
      );
      return Promise.all(analysisPromises);
    });

    const results = await Promise.all(videoPromises);
    return results.flat();

  } catch (error) {
    console.error("Error fetching or analyzing YouTube data:", error);
    // In case of an error (e.g., invalid API key), return an empty array
    // to prevent the application from crashing.
    return [];
  }
}
