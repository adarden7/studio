export type Channel = {
  id: string;
  name: string;
  avatarUrl: string;
  websiteUrl?: string;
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
};

export type ServiceSegment = {
  segmentName: string;
  durationInMinutes: number;
};

export type AnalysisResult = {
  thematicConsistency: string;
  estimatedNumberOfSongs: number;
  songStyleClassification: 'Traditional' | 'Contemporary' | 'Hybrid';
  keySongHymnList: string[];
  segments: ServiceSegment[];
  coherenceScore: number;
  alignmentRating: 'Low' | 'Medium' | 'High';
  supportingEvidence: string;
};

export type AnalyzedVideo = RawVideo & AnalysisResult & {
  channel: Channel;
  daysSinceUpload: number;
};

export type VideoFilters = {
  eventType: 'any' | 'completed' | 'live' | 'upcoming';
  videoDuration: 'any' | 'long' | 'medium' | 'short' | 'veryLong';
}

    