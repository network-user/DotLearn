import tracksData from './tracks.data.json';

export interface Track {
  id: string;
  title: string;
  description: string;
  descriptionEn?: string;
  targetRole?: string;
  topicSlugs: string[];
  optionalSlugs?: string[];
}

export const tracks: readonly Track[] = tracksData as Track[];

export const getTrack = (id: string): Track | undefined => tracks.find((track) => track.id === id);

export const trackMemberSlugs = (track: Track): string[] => [
  ...track.topicSlugs,
  ...(track.optionalSlugs ?? []),
];

export const trackDescription = (track: Track, language: string): string =>
  (language === 'ru' ? track.description : track.descriptionEn) ?? track.description;
