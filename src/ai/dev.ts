'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-shayari-templates.ts';
import '@/ai/flows/ai-roleplay-flow.ts';
import '@/ai/flows/text-to-speech-flow.ts';
import '@/ai/flows/dictionary-chat-flow.ts';
