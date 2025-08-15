'use server';
/**
 * @fileOverview AI-powered ad moderation flow for marketplace ads.
 *
 * - moderateAd - A function that moderates an ad using AI and provides feedback.
 * - ModerateAdInput - The input type for the moderateAd function.
 * - ModerateAdOutput - The return type for the moderateAd function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ModerateAdInputSchema = z.object({
  adTitle: z.string().describe('The title of the ad.'),
  adDescription: z.string().describe('The description of the ad.'),
  adCategory: z.string().describe('The category of the ad.'),
  adPrice: z.number().describe('The price of the ad.'),
  adImage: z
    .string()
    .describe(
      "A photo of the ad's product, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ModerateAdInput = z.infer<typeof ModerateAdInputSchema>;

const ModerateAdOutputSchema = z.object({
  isApproved: z.boolean().describe('Whether the ad is approved or not.'),
  feedback: z.string().describe('Feedback on how to improve the ad.'),
});
export type ModerateAdOutput = z.infer<typeof ModerateAdOutputSchema>;

export async function moderateAd(input: ModerateAdInput): Promise<ModerateAdOutput> {
  return moderateAdFlow(input);
}

const moderateAdPrompt = ai.definePrompt({
  name: 'moderateAdPrompt',
  input: {schema: ModerateAdInputSchema},
  output: {schema: ModerateAdOutputSchema},
  prompt: `You are an AI ad moderator for the TalkFast marketplace. Your job is to review ads and provide feedback to the user on how to improve their ad to meet the platform's guidelines.

Ad Title: {{{adTitle}}}
Ad Description: {{{adDescription}}}
Ad Category: {{{adCategory}}}
Ad Price: {{{adPrice}}}
Ad Image: {{media url=adImage}}

Based on the information provided, determine if the ad is appropriate for the platform. If not, provide specific feedback on how to improve the ad so that it meets the platform's guidelines. The guidelines are:

1.  The ad must be for a legal product or service.
2.  The ad must not be misleading or deceptive.
3.  The ad must not be offensive or discriminatory.
4.  The ad image must be clear and relevant to the product or service being advertised.

Output whether or not the ad is approved, and then provide specific feedback on how to improve the ad. If the ad is approved, the feedback can be positive and encouraging.

Please adhere to the output schema format.`,
});

const moderateAdFlow = ai.defineFlow(
  {
    name: 'moderateAdFlow',
    inputSchema: ModerateAdInputSchema,
    outputSchema: ModerateAdOutputSchema,
  },
  async input => {
    const {output} = await moderateAdPrompt(input);
    return output!;
  }
);
