'use client';

export type Channel = {
  id: string;
  name: string;
  avatarUrl: string;
  websiteUrl?: string;
  description?: string;
  unsubscribedTrailer?: string;
};

export type RawVideo = {
  id: string;
  title: string;
  description: string;
  viewCount: number;
  commentCount: number;
  uploadDate: string; // ISO 8601 format
  duration?: string; // ISO 8601 format
  channelId: string;
};

export type SelectableVideo = {
  id: string;
  title: string;
  uploadDate: string;
  channel: Channel;
  duration?: string; // ISO 8601 format
};

export type ServiceSegment = {
  segmentName: string;
  startTime: string;
  endTime: string;
  durationInMinutes: number;
  leader: string;
};

export type Song = {
  title:string;
  artist?: string;
  genre: 'Hymn' | 'Contemporary' | 'Gospel';
  bpm?: number;
  theologicalConsistency?: 'High' | 'Medium' | 'Low';
  keyThemes: string[];
  adorationRevelation: 'Adoration' | 'Revelation' | 'Both';
};

export type AnalysisResult = {
  videoId: string; // Added to match the schema for analyzed_videos
  thematicConsistency: string;
  estimatedNumberOfSongs: number;
  songStyleClassification: 'Traditional' | 'Contemporary' | 'Hybrid';
  keySongHymnList: Song[];
  serviceSegments: (Omit<ServiceSegment, 'durationInMinutes'>)[];
  coherenceScore: number;
  alignmentRating: 'Low' | 'Medium' | 'High';
  supportingEvidence: string;
};

export type AnalyzedVideo = RawVideo &
  Omit<AnalysisResult, 'videoId' | 'serviceSegments'> & { // Omit videoId as it's the same as RawVideo's id
    segments: ServiceSegment[];
    channel: Channel;
    daysSinceUpload: number;
    weekKey: string; // e.g., "2023-W40"
  };

export type VideoFilters = {
  // No filters are currently defined as the video selection UI has been simplified.
  // This can be extended in the future.
};

export type Role = {
    id: string;
    name: string;
}

export type Team = {
    id: string;
    name: string;
}

export type User = {
    id: string;
    name: string;
    teams: string[];
    roles: string[];
    createdAt: string;
};

export type ServiceAssignment = {
    praiseLeaderId?: string;
    praiseTeam?: string;
}

export type WorshipSetSettings = {
    newSongsPerWeek: number;
    newSongsPerMonth: number;
    newSongsPerQuarter: number;
    newSongsPerYear: number;
    genreDiversity: {
        contemporary: number;
        gospel: number;
        hymn: number;
    };
};

export type ApiSettings = {
    youtubeApiKey: string;
    channelIds: string[];
}
