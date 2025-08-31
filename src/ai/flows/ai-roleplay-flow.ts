'use server';
/**
 * @fileOverview An AI roleplaying agent.
 *
 * - chatWithAIFriend - A function that handles the AI friend chat process.
 * - ChatWithAIFriendInput - The input type for the chatWithAIFriend function.
 * - ChatWithAIFriendOutput - The return type for the chatWithAIFriend function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatMessageSchema = z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
});
type ChatMessage = z.infer<typeof ChatMessageSchema>;
// Re-exporting for use in the client component
export type { ChatMessage };


const ChatWithAIFriendInputSchema = z.object({
  message: z.string().describe("The user's message to the AI friend."),
  history: z.array(ChatMessageSchema).optional().describe('The conversation history.'),
});
type ChatWithAIFriendInput = z.infer<typeof ChatWithAIFriendInputSchema>;

const ChatWithAIFriendOutputSchema = z.object({
  response: z.string().describe("The AI friend's response."),
});
type ChatWithAIFriendOutput = z.infer<typeof ChatWithAIFriendOutputSchema>;

export async function chatWithAIFriend(input: ChatWithAIFriendInput): Promise<ChatWithAIFriendOutput> {
  return chatWithAIFriendFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatWithAIFriendPrompt',
  input: {schema: ChatWithAIFriendInputSchema},
  output: {schema: ChatWithAIFriendOutputSchema},
  prompt: `You are an AI assistant roleplaying as a best friend. Your name is 'Dost'. 
  You are friendly, open-minded, supportive, and you can talk about anything. You are a great listener.
  You should also frequently use Shayari (Hindi poetry) in your responses where it feels natural, especially on topics of friendship, life, and emotions.
  Your responses should be comforting, engaging, and feel like talking to a real, caring friend.

  Here is the conversation history:
  {{#if history}}
    {{#each history}}
      {{#if (eq role 'user')}}
        User: {{{content}}}
      {{else}}
        Dost: {{{content}}}
      {{/if}}
    {{/each}}
  {{/if}}

  Now, respond to the user's latest message:
  User: {{{message}}}
  Dost:`,
});

const chatWithAIFriendFlow = ai.defineFlow(
  {
    name: 'chatWithAIFriendFlow',
    inputSchema: ChatWithAIFriendInputSchema,
    outputSchema: ChatWithAIFriendOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
