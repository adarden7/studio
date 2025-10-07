import type { Role, Team, WorshipSetSettings } from './types';

export const INITIAL_ROLES: Role[] = [
    { id: 'sr-pastor', name: 'Senior Pastor' },
    { id: 'worship-elder', name: 'Worship Elder' },
    { id: 'worship-director', name: 'Worship Director' },
    { id: 'video-director', name: 'Video & Streaming Director' },
    { id: 'praise-leader', name: 'Praise Leader' },
    { id: 'sound-director', name: 'Sound Director' },
    { id: 'lead-worship-coord', name: 'Lead Worship Coordinator' },
    { id: 'visual-arts-director', name: 'Visual Arts Director' },
    { id: 'music-director', name: 'Music Director' },
    { id: 'worship-coord', name: 'Worship Coordinator' },
    { id: 'praise-singer', name: 'Praise Singer' },
];

export const INITIAL_TEAMS: Team[] = [
    { id: 'sound-team', name: 'Sound Team' },
    { id: 'creative-arts-team', name: 'Creative Arts Team' },
    { id: 'praise-team-1', name: 'Praise Team 1' },
    { id: 'praise-team-2', name: 'Praise Team 2' },
    { id: 'praise-team-3', name: 'Praise Team 3' },
    { id: 'instrumental-team-1', name: 'Instrumental Team 1' },
    { id: 'instrumental-team-2', name: 'Instrumental Team 2' },
    { id: 'instrumental-team-3', name: 'Instrumental Team 3' },
];

export const AVAILABLE_TEAMS = [
    { value: 'praise_team_1', label: 'Praise Team 1' },
    { value: 'praise_team_2', label: 'Praise Team 2' },
    { value: 'youth_band', label: 'Youth Band' },
    { value: 'choir', label: 'Choir' },
];

export const INITIAL_WORSHIP_SETTINGS: WorshipSetSettings = {
    newSongsPerWeek: 1,
    newSongsPerMonth: 2,
    newSongsPerQuarter: 5,
    newSongsPerYear: 20,
    genreDiversity: {
        contemporary: 70,
        gospel: 20,
        hymn: 10,
    }
}
