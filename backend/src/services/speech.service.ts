import speech from '@google-cloud/speech';

export class SpeechService {
  private client: speech.SpeechClient;

  constructor() {
    // Uses GOOGLE_APPLICATION_CREDENTIALS env var for auth
    this.client = new speech.SpeechClient();
  }

  async transcribeAudio(
    audioBuffer: Buffer,
    encoding: string = 'LINEAR16',
    sampleRate: number = 16000,
    languageCode: string = 'es-PE'
  ): Promise<string> {
    const audioContent = audioBuffer.toString('base64');

    const request: speech.protos.google.cloud.speech.v1.IRecognizeRequest = {
      audio: {
        content: audioContent,
      },
      config: {
        encoding:
          encoding as speech.protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding,
        sampleRateHertz: sampleRate,
        languageCode,
        enableAutomaticPunctuation: true,
        model: 'default',
        useEnhanced: true,
        speechContexts: [
          {
            phrases: [
              'medicamento',
              'cita',
              'médico',
              'doctor',
              'pastilla',
              'dolor',
              'síntoma',
              'recordatorio',
              'presión arterial',
              'glucosa',
              'insulina',
            ],
          },
        ],
      },
    };

    const [response] = await this.client.recognize(request);

    if (!response.results || response.results.length === 0) {
      return '';
    }

    const transcript = response.results
      .map((result) => {
        const alt = result.alternatives?.[0];
        return alt?.transcript ?? '';
      })
      .join(' ')
      .trim();

    return transcript;
  }
}

export const speechService = new SpeechService();
