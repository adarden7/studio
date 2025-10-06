'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/analyze-video-content.ts';
import '@/ai/flows/suggest-key-songs.ts';
import '@/ai/flows/find-channel-website.ts';
import '@/ai/flows/analyze-service-segments.ts';
import '@/ai/flows/analyze-thematic-coherence.ts';
import '@/ai/flows/analyze-value-alignment.ts';
