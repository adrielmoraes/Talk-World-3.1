'use server';
/**
 * @fileOverview Implements real-time translation suggestions for messages.
 *
 * - suggestTranslation - Suggests a translation for the given text.
 * - SuggestTranslationInput - The input type for the suggestTranslation function.
 * - SuggestTranslationOutput - The return type for the suggestTranslation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestTranslationInputSchema = z.object({
  text: z.string().describe('The text to translate.'),
  sourceLanguage: z.string().describe('The language of the text.'),
  targetLanguage: z.string().describe('The language to translate the text to.'),
});
export type SuggestTranslationInput = z.infer<typeof SuggestTranslationInputSchema>;

const SuggestTranslationOutputSchema = z.object({
  translation: z.string().describe('The translated text.'),
});
export type SuggestTranslationOutput = z.infer<typeof SuggestTranslationOutputSchema>;

export async function suggestTranslation(input: SuggestTranslationInput): Promise<SuggestTranslationOutput> {
  return suggestTranslationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestTranslationPrompt',
  input: {schema: SuggestTranslationInputSchema},
  output: {schema: SuggestTranslationOutputSchema},
  prompt: `Translate the following text from {{sourceLanguage}} to {{targetLanguage}}:\n\n{{text}}`,
});

const suggestTranslationFlow = ai.defineFlow(
  {
    name: 'suggestTranslationFlow',
    inputSchema: SuggestTranslationInputSchema,
    outputSchema: SuggestTranslationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
