'use server';

/**
 * @fileOverview A Shayari template generator AI agent.
 *
 * - generateShayariTemplates - A function that generates Shayari templates.
 * - GenerateShayariTemplatesInput - The input type for the generateShayariTemplates function.
 * - GenerateShayariTemplatesOutput - The return type for the generateShayariTemplates function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateShayariTemplatesInputSchema = z.object({
  topic: z.string().describe('The topic or theme for the Shayari.'),
  keywords: z.string().describe('Comma-separated keywords to inspire the Shayari.'),
  style: z.string().optional().describe('The desired style or tone of the Shayari (e.g., romantic, sad, funny).'),
  length: z.string().optional().describe('The desired length of the Shayari (e.g., short, medium, long).'),
});
export type GenerateShayariTemplatesInput = z.infer<typeof GenerateShayariTemplatesInputSchema>;

const GenerateShayariTemplatesOutputSchema = z.object({
  templates: z.array(z.string()).describe('An array of generated Shayari templates.'),
});
export type GenerateShayariTemplatesOutput = z.infer<typeof GenerateShayariTemplatesOutputSchema>;

export async function generateShayariTemplates(input: GenerateShayariTemplatesInput): Promise<GenerateShayariTemplatesOutput> {
  return generateShayariTemplatesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateShayariTemplatesPrompt',
  input: {schema: GenerateShayariTemplatesInputSchema},
  output: {schema: GenerateShayariTemplatesOutputSchema},
  prompt: `You are a skilled poet specializing in crafting Shayari.

  Based on the provided topic, keywords, and desired style/length, generate several unique Shayari templates.
  Each template should be suitable for creating engaging posts.

  Topic: {{{topic}}}
  Keywords: {{{keywords}}}
  Style: {{{style}}}
  Length: {{{length}}}

  Templates:
  - Template 1
  - Template 2
  - Template 3
  `,
});

const generateShayariTemplatesFlow = ai.defineFlow(
  {
    name: 'generateShayariTemplatesFlow',
    inputSchema: GenerateShayariTemplatesInputSchema,
    outputSchema: GenerateShayariTemplatesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
