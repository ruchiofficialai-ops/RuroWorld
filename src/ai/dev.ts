'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-shayari-templates.ts';
import '@/ai/flows/generate-image-flow.ts';
