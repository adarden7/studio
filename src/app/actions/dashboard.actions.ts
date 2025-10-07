
'use server';

import type { AnalyzedVideo, RawVideo, Channel, SelectableVideo, ServiceSegment } from '@/lib/types';
import { analyzeVideoContent } from '@/ai/flows/analyze-video-content';
import { findChannelWebsite } from '@/ai/flows/find-channel-website';
import { analyzeThematicCoherence } from '@/ai/flows/analyze-thematic-coherence';
import { analyzeValueAlignment } from '@/ai/flows/analyze-value-alignment';
import { getWeek, parseISO } from 'date-fns';
import { initializeFirebase } from '@/firebase/index';
import { doc, setDoc } from 'firebase/firestore';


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
      return { isValid: true, message: 'API Key is valid and has access.' };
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

async function getVideosDetails(videoIds: string[], apiKey: string): Promise<RawVideo[]> {
    if (videoIds.length === 0) return [];

    let fetchedVideos: RawVideo[] = [];
    const videoIdChunks = [];
    for (let i = 0; i < videoIds.length; i += 50) {
        videoIdChunks.push(videoIds.slice(i, i + 50));
    }

    for (const chunk of videoIdChunks) {
        try {
            const videoResponse = await fetch(`${YOUTUBE_API_URL}/videos?part=snippet,statistics,contentDetails&id=${chunk.join(',')}&key=${apiKey}`);
            const videoData = await videoResponse.json();
        
            if (videoData.items) {
                 const videos = videoData.items.map((item: any) => ({
                    id: item.id,
                    title: item.snippet.title,
                    description: item.snippet.description,
                    viewCount: parseInt(item.statistics?.viewCount, 10) || 0,
                    commentCount: parseInt(item.statistics?.commentCount, 10) || 0,
                    uploadDate: item.snippet.publishedAt,
                    duration: item.contentDetails?.duration,
                    channelId: item.snippet.channelId,
                }));
                fetchedVideos = fetchedVideos.concat(videos);
            }
        } catch (error) {
            console.error(`Failed to fetch video details for chunk`, error);
        }
    }

    return fetchedVideos;
}

export async function getSelectableVideos(channelIds: string[], apiKey: string): Promise<SelectableVideo[]> {
    if (!apiKey) {
        throw new Error('YouTube API key is not configured.');
    }
    if (!channelIds || channelIds.length === 0) {
        return [];
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
        const videoIdPromises = channelIds.map(async (channelId) => {
            const response = await fetch(`${YOUTUBE_API_URL}/search?key=${apiKey}&channelId=${channelId}&part=id&order=date&maxResults=50&type=video&publishedAfter=${thirtyDaysAgo.toISOString()}`);
            const data = await response.json();
            if (data.error) {
                // Propagate YouTube API errors
                throw new Error(data.error.message || `An error occurred while fetching videos for channel ${channelId}.`);
            }
            return data.items ? data.items.map((item: any) => item.id.videoId) : [];
        });

        const videoIdArrays = await Promise.all(videoIdPromises);
        const allVideoIds = [...new Set(videoIdArrays.flat())];

        if (allVideoIds.length === 0) return [];

        // We need video and channel details to show the selection list
        const videoDetails = await getVideosDetails(allVideoIds, apiKey);
        
        const allChannelIds = [...new Set(videoDetails.map(v => v.channelId))];
        const channelDetailsMap = new Map<string, Channel>();
        const channelDetailsPromises = allChannelIds.map(id => getChannelDetails(id, apiKey));
        const channelDetailsArray = await Promise.all(channelDetailsPromises);
        channelDetailsArray.forEach(ch => channelDetailsMap.set(ch.id, ch));

        return videoDetails.map(video => ({
            id: video.id,
            title: video.title,
            uploadDate: video.uploadDate,
            duration: video.duration,
            channel: channelDetailsMap.get(video.channelId)!
        })).sort((a,b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());

    } catch (error) {
        console.error("Error fetching video IDs by channel:", error);
        // Re-throw the error to be caught by the caller in page.tsx
        throw error;
    }
}


function convertTimeToSeconds(time: string): number {
  if (!time) return 0;
  const parts = time.split(':').map(Number);
  if (parts.length === 3) { // HH:MM:SS
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) { // MM:SS
    return parts[0] * 60 + parts[1];
  }
  return 0;
}


export async function getAnalysisData(videoIds: string[], apiKey: string): Promise<AnalyzedVideo[]> {
  if (!apiKey) {
    throw new Error('YouTube API key is not configured.');
  }
  if (!videoIds || videoIds.length === 0) {
    return [];
  }
  
  try {
    const { firestore } = initializeFirebase();

    const allVideos = await getVideosDetails(videoIds, apiKey);
    
    // Persist raw data to Firestore
    for (const video of allVideos) {
      try {
        const videoRef = doc(firestore, 'raw_videos', video.id);
        // Using setDoc with merge:true acts as an upsert.
        await setDoc(videoRef, video, { merge: true });
      } catch (dbError) {
         console.error(`Failed to save raw video ${video.id} to Firestore:`, dbError);
         // We can choose to continue without this video or handle it differently
      }
    }
    
    const allChannelIds = [...new Set(allVideos.map(v => v.channelId))];
    
    const channelDetailsMap = new Map<string, Channel>();
    const channelDetailsPromises = allChannelIds.map(id => getChannelDetails(id, apiKey));
    const channelDetailsArray = await Promise.all(channelDetailsPromises);
    channelDetailsArray.forEach(ch => channelDetailsMap.set(ch.id, ch));

    const analysisPromises = allVideos.map(async (video) => {
      const channel = channelDetailsMap.get(video.channelId);
      if (!channel) return null;

      try {
        const [contentAnalysis, valueAlignment] = await Promise.all([
          analyzeVideoContent({ videoId: video.id, videoTitle: video.title, videoDescription: video.description }),
          analyzeValueAlignment({ videoDescription: video.description }),
        ]);

        const segmentsWithDurations: ServiceSegment[] = (contentAnalysis.serviceSegments || []).map(segment => {
            const startSeconds = convertTimeToSeconds(segment.startTime);
            const endSeconds = convertTimeToSeconds(segment.endTime);
            const durationInMinutes = Math.round((endSeconds - startSeconds) / 60);
            return {
                segmentName: segment.segmentName,
                durationInMinutes: durationInMinutes,
                leader: segment.leader || 'N/A',
            };
        });
        
        const coherenceAnalysis = (contentAnalysis.keySongHymnList || []).length > 0 
            ? await analyzeThematicCoherence({ sermonTheme: contentAnalysis.sermonTheme, songList: contentAnalysis.keySongHymnList.map(s => s.title) }) 
            : { coherenceScore: 0 };
        
        const uploadDate = parseISO(video.uploadDate);
        const daysSinceUpload = Math.floor((new Date().getTime() - uploadDate.getTime()) / (1000 * 3600 * 24));
        const weekNumber = getWeek(uploadDate, { weekStartsOn: 1 });
        const year = uploadDate.getFullYear();
        const weekKey = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
        
        const analyzedData = {
          ...video,
          weekKey,
          thematicConsistency: contentAnalysis.sermonTheme,
          estimatedNumberOfSongs: (contentAnalysis.keySongHymnList || []).length,
          songStyleClassification: contentAnalysis.songStyleClassification,
          keySongHymnList: contentAnalysis.keySongHymnList || [],
          segments: segmentsWithDurations,
          ...valueAlignment,
          ...coherenceAnalysis,
          channel,
          daysSinceUpload,
        };

        try {
            const analysisRef = doc(firestore, 'analyzed_videos', video.id);
            await setDoc(analysisRef, {
              videoId: video.id,
              thematicConsistency: contentAnalysis.sermonTheme,
              estimatedNumberOfSongs: (contentAnalysis.keySongHymnList || []).length,
              songStyleClassification: contentAnalysis.songStyleClassification,
              keySongHymnList: contentAnalysis.keySongHymnList || [],
              segments: segmentsWithDurations,
              coherenceScore: coherenceAnalysis.coherenceScore,
              alignmentRating: valueAlignment.alignmentRating,
              supportingEvidence: valueAlignment.supportingEvidence,
            }, { merge: true });
        } catch (dbError) {
            console.error(`Failed to save analyzed data for video ${video.id} to Firestore:`, dbError);
        }

        return analyzedData;

      } catch (aiError) {
        console.error(`AI analysis failed for video ${video.id}:`, aiError);
        // If AI fails, return null to skip this video from the final results.
        return null;
      }
    });
    
    const results = await Promise.all(analysisPromises);
    // Filter out any null results from failed analyses
    return results.filter(Boolean) as AnalyzedVideo[];
  } catch (error) {
    console.error("Error fetching or analyzing YouTube data:", error);
    // Re-throw the error to be caught by the caller in page.tsx
    throw error;
  }
}
