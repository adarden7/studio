import type { AnalyzedVideo, Channel } from './types';
import { PlaceHolderImages } from './placeholder-images';

const channelDetails: Record<string, Channel> = {
  'UC1': { id: 'UC1', name: 'Elevation Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'elevation-avatar')?.imageUrl ?? '' },
  'UC2': { id: 'UC2', name: 'Life.Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'lifechurch-avatar')?.imageUrl ?? '' },
  'UC3': { id: 'UC3', name: 'Hillsong Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'hillsong-avatar')?.imageUrl ?? '' },
};

const themes = ['Faith', 'Grace', 'Redemption', 'Community', 'Hope', 'Worship', 'Purpose'];
const styles: ('Traditional' | 'Contemporary' | 'Hybrid')[] = ['Contemporary', 'Contemporary', 'Hybrid', 'Contemporary'];
const songs = [
  ['O Come to the Altar', 'Jireh', 'Graves Into Gardens'],
  ['The Blessing', 'Way Maker', 'See a Victory'],
  ['What a Beautiful Name', 'Who You Say I Am', 'Oceans (Where Feet May Fail)'],
  ['Goodness of God', 'King of Kings', 'Raise a Hallelujah'],
];

function generateRandomData(channelKey: 'UC1' | 'UC2' | 'UC3', videoCount: number): AnalyzedVideo[] {
  const channel = channelDetails[channelKey];
  const videos: AnalyzedVideo[] = [];

  for (let i = 0; i < videoCount; i++) {
    const uploadDate = new Date();
    uploadDate.setDate(uploadDate.getDate() - (i * 7 + Math.floor(Math.random() * 5)));
    const daysSinceUpload = Math.floor((new Date().getTime() - uploadDate.getTime()) / (1000 * 3600 * 24));
    const theme = themes[Math.floor(Math.random() * themes.length)];

    videos.push({
      id: `${channel.id}-v${i + 1}`,
      title: `${theme} | ${channel.name} Worship Service`,
      description: `Join us for a powerful time of worship and a message about ${theme}. Songs include ${songs[i % songs.length].join(', ')}.`,
      viewCount: Math.floor(Math.random() * 100000) + 5000,
      commentCount: Math.floor(Math.random() * 1000) + 50,
      uploadDate: uploadDate.toISOString(),
      daysSinceUpload,
      channel,
      thematicConsistency: theme,
      estimatedNumberOfSongs: Math.floor(Math.random() * 3) + 3,
      songStyleClassification: styles[Math.floor(Math.random() * styles.length)],
      keySongHymnList: songs[i % songs.length],
    });
  }
  return videos;
}

export const MOCK_ANALYSIS_DATA: AnalyzedVideo[] = [
  ...generateRandomData('UC1', 10),
  ...generateRandomData('UC2', 10),
  ...generateRandomData('UC3', 10),
];
