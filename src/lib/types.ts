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
};

export type AnalysisResult = {
  thematicConsistency: string;
  estimatedNumberOfSongs: number;
  songStyleClassification: 'Traditional' | 'Contemporary' | 'Hybrid';
  keySongHymnList: string[];
};

export type AnalyzedVideo = RawVideo & AnalysisResult & {
  channel: Channel;
  daysSinceUpload: number;
};
