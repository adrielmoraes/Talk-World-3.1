
'use server';
/**
 * @fileOverview A flow for processing voice messages.
 * It handles speech-to-text, translation, and text-to-speech.
 *
 * - processVoiceMessage - A function that handles the voice message processing.
 * - ProcessVoiceMessageInput - The input type for the processVoiceMessage function.
 * - ProcessVoiceMessageOutput - The return type for the processVoiceMessage function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';
import wav from 'wav';

const ProcessVoiceMessageInputSchema = z.object({
  audioDataUri: z.string().describe("The voice message audio as a data URI."),
  sourceLanguage: z.string().describe("The language of the original audio."),
  targetLanguage: z.string().describe("The language for the translated audio."),
  gender: z.enum(['male', 'female', 'unspecified']).describe('The gender of the speaker for voice synthesis.'),
});
export type ProcessVoiceMessageInput = z.infer<typeof ProcessVoiceMessageInputSchema>;

const ProcessVoiceMessageOutputSchema = z.object({
  transcript: z.string().describe('The transcribed text from the audio.'),
  translatedAudioUri: z.string().describe('The data URI of the translated and synthesized audio.'),
});
export type ProcessVoiceMessageOutput = z.infer<typeof ProcessVoiceMessageOutputSchema>;


async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs = [] as any[];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const sttPrompt = ai.definePrompt({
    name: 'sttPrompt',
    input: { schema: z.object({ audioDataUri: z.string() }) },
    prompt: `Transcribe the following audio recording. The transcription should be plain text. Audio: {{media url=audioDataUri}}`,
    model: 'googleai/gemini-2.0-flash'
});


const ttsFlow = ai.defineFlow(
  {
    name: 'ttsFlow',
    inputSchema: z.object({
        text: z.string(),
        gender: z.enum(['male', 'female', 'unspecified']),
    }),
    outputSchema: z.string(),
  },
  async ({text, gender}) => {
    // Choose voice based on gender
    // Algenib is a male voice, Achernar is a female voice.
    const voiceName = gender === 'female' ? 'Achernar' : 'Algenib';
    
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
      prompt: text,
    });
    if (!media) {
      throw new Error('no media returned');
    }
    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );
    const wavBase64 = await toWav(audioBuffer);
    return `data:audio/wav;base64,${wavBase64}`;
  }
);

const translationPrompt = ai.definePrompt({
  name: 'translationPromptForVoice',
  input: {
    schema: z.object({
      text: z.string(),
      sourceLanguage: z.string(),
      targetLanguage: z.string(),
    }),
  },
  prompt: `Translate the following text from {{sourceLanguage}} to {{targetLanguage}}:\n\n{{text}}`,
});

export const processVoiceMessageFlow = ai.defineFlow(
  {
    name: 'processVoiceMessageFlow',
    inputSchema: ProcessVoiceMessageInputSchema,
    outputSchema: ProcessVoiceMessageOutputSchema,
  },
  async (input) => {
    // 1. Speech-to-Text
    const sttResult = await sttPrompt({ audioDataUri: input.audioDataUri });
    const transcript = sttResult.output || '';

    // 2. Translation
    const translationResult = await translationPrompt({
        text: transcript,
        sourceLanguage: input.sourceLanguage,
        targetLanguage: input.targetLanguage
    });
    const translatedText = translationResult.output || '';

    // 3. Text-to-Speech
    const translatedAudioUri = await ttsFlow({
        text: translatedText,
        gender: input.gender,
    });

    return {
      transcript: transcript,
      translatedAudioUri: translatedAudioUri,
    };
  }
);


export async function processVoiceMessage(input: ProcessVoiceMessageInput): Promise<ProcessVoiceMessageOutput> {
  return processVoiceMessageFlow(input);
}
