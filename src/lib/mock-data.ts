import type { AnalyzedVideo, Channel, Song } from './types';
import { PlaceHolderImages } from './placeholder-images';

const channelDetails: Record<string, Channel> = {
  'UC_x5XG1OV2P6uZZ5FSM9Ttw': { id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw', name: 'Google for Developers', avatarUrl: 'https://yt3.ggpht.com/ytc/AIdro_k-39-3GMg9NAnb2xTMCW_IxdqPTrS8FisC4N2hXg=s88-c-k-c0x00ffffff-no-rj' },
  'UC1': { id: 'UC1', name: 'Elevation Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'elevation-avatar')?.imageUrl ?? '' },
  'UC2': { id: 'UC2', name: 'Life.Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'lifechurch-avatar')?.imageUrl ?? '' },
  'UC3': { id: 'UC3', name: 'Hillsong Church', avatarUrl: PlaceHolderImages.find(img => img.id === 'hillsong-avatar')?.imageUrl ?? '' },
};

const themes = ['Faith', 'Grace', 'Redemption', 'Community', 'Hope', 'Worship', 'Purpose'];
const styles: ('Traditional' | 'Contemporary' | 'Hybrid')[] = ['Contemporary', 'Contemporary', 'Hybrid', 'Contemporary'];

const songPool: Song[] = [
    { title: 'O Come to the Altar', genre: 'Contemporary', bpm: 72, theologicalConsistency: 'High', keyThemes: ['Invitation', 'Redemption', 'Grace'], adorationRevelation: 'Adoration' },
    { title: 'Jireh', genre: 'Contemporary', bpm: 138, theologicalConsistency: 'High', keyThemes: ['Provider', 'Faith', 'Trust'], adorationRevelation: 'Adoration' },
    { title: 'Graves Into Gardens', genre: 'Contemporary', bpm: 144, theologicalConsistency: 'High', keyThemes: ['Transformation', 'Victory', 'Power'], adorationRevelation: 'Adoration' },
    { title: 'The Blessing', genre: 'Contemporary', bpm: 70, theologicalConsistency: 'High', keyThemes: ['Blessing', 'Favor', 'Presence'], adorationRevelation: 'Both' },
    { title: 'Way Maker', genre: 'Gospel', bpm: 136, theologicalConsistency: 'High', keyThemes: ['Miracles', 'Promise Keeper', 'Light'], adorationRevelation: 'Both' },
    { title: 'See a Victory', genre: 'Contemporary', bpm: 148, theologicalConsistency: 'High', keyThemes: ['Victory', 'Warfare', 'Faith'], adorationRevelation: 'Adoration' },
    { title: 'What a Beautiful Name', genre: 'Contemporary', bpm: 68, theologicalConsistency: 'High', keyThemes: ['Name of Jesus', 'Power', 'Majesty'], adorationRevelation: 'Revelation' },
    { title: 'Who You Say I Am', genre: 'Contemporary', bpm: 86, theologicalConsistency: 'High', keyThemes: ['Identity in Christ', 'Freedom', 'Child of God'], adorationRevelation: 'Revelation' },
    { title: 'Oceans (Where Feet May Fail)', genre: 'Contemporary', bpm: 62, theologicalConsistency: 'High', keyThemes: ['Trust', 'Faith', 'Calling'], adorationRevelation: 'Adoration' },
    { title: 'Goodness of God', genre: 'Contemporary', bpm: 63, theologicalConsistency: 'High', keyThemes: ['Faithfulness', 'Goodness', 'Mercy'], adorationRevelation: 'Revelation' },
    { title: 'King of Kings', genre: 'Contemporary', bpm: 74, theologicalConsistency: 'High', keyThemes: ['Praise', 'Majesty', 'Salvation Story'], adorationRevelation: 'Revelation' },
    { title: 'Raise a Hallelujah', genre: 'Gospel', bpm: 82, theologicalConsistency: 'High', keyThemes: ['Praise as a Weapon', 'Breakthrough', 'Victory'], adorationRevelation: 'Adoration' },
    { title: 'Amazing Grace', genre: 'Hymn', bpm: 60, theologicalConsistency: 'High', keyThemes: ['Grace', 'Redemption', 'Testimony'], adorationRevelation: 'Revelation' },
    { title: 'How Great Thou Art', genre: 'Hymn', bpm: 65, theologicalConsistency: 'High', keyThemes: ['Awe', 'Majesty of God', 'Creation'], adorationRevelation: 'Revelation' },
];

const leaders = ['Alex', 'Brian', 'Chris', 'David', 'Emily', 'Sarah'];
const pastors = ['Pastor Steven', 'Pastor Craig', 'Pastor Brian'];

// Helper to get a random subset of songs
const getSongSet = (): Song[] => {
    const shuffled = [...songPool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, Math.floor(Math.random() * 2) + 3); // Return 3 or 4 songs
}


function generateRandomData(channelKey: 'UC1' | 'UC2' | 'UC3', videoCount: number): AnalyzedVideo[] {
  const channel = channelDetails[channelKey];
  const videos: AnalyzedVideo[] = [];

  for (let i = 0; i < videoCount; i++) {
    const uploadDate = new Date();
    uploadDate.setDate(uploadDate.getDate() - (i * 7 + Math.floor(Math.random() * 5)));
    const daysSinceUpload = Math.floor((new Date().getTime() - uploadDate.getTime()) / (1000 * 3600 * 24));
    const theme = themes[Math.floor(Math.random() * themes.length)];
    const songSet = getSongSet();
    const worshipLeader = leaders[Math.floor(Math.random() * leaders.length)];
    const pastor = pastors[Math.floor(Math.random() * pastors.length)];

    videos.push({
      id: `${channel.id}-v${i + 1}`,
      title: `${theme} | ${channel.name} Worship Service`,
      description: `Join us for a powerful time of worship and a message about ${theme}. Songs include ${songSet.map(s => s.title).join(', ')}.`,
      viewCount: Math.floor(Math.random() * 100000) + 5000,
      commentCount: Math.floor(Math.random() * 1000) + 50,
      uploadDate: uploadDate.toISOString(),
      daysSinceUpload,
      channel,
      thematicConsistency: theme,
      estimatedNumberOfSongs: songSet.length,
      songStyleClassification: styles[Math.floor(Math.random() * styles.length)],
      keySongHymnList: songSet,
      segments: [
          { segmentName: 'Opening Worship', durationInMinutes: 15 + Math.floor(Math.random() * 5) - 2, leader: worshipLeader },
          { segmentName: 'Announcements', durationInMinutes: 5 + Math.floor(Math.random() * 3) - 1, leader: 'Host' },
          { segmentName: 'Sermon', durationInMinutes: 40 + Math.floor(Math.random() * 10) - 5, leader: pastor },
          { segmentName: 'Closing Worship', durationInMinutes: 10 + Math.floor(Math.random() * 5) - 2, leader: worshipLeader },
      ],
      coherenceScore: 70 + Math.floor(Math.random() * 30),
      alignmentRating: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)] as 'Low' | 'Medium' | 'High',
      supportingEvidence: 'Analysis based on mock data patterns.',
      duration: 'PT1H30M',
    });
  }
  return videos;
}

export const MOCK_ANALYSIS_DATA: AnalyzedVideo[] = [
  ...generateRandomData('UC1', 10),
  ...generateRandomData('UC2', 10),
  ...generateRandomData('UC3', 10),
];
