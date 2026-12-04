export interface VoiceCallbacks {
  onListeningChange: (listening: boolean) => void;
  onInterimTranscript: (text: string) => void;
  onFinalTranscript: (text: string) => void;
  onError: (message: string) => void;
}

export class VoiceCommandController {
  private recognition: SpeechRecognition | null = null;
  private listening = false;
  private callbacks: VoiceCallbacks;

  constructor(callbacks: VoiceCallbacks) {
    this.callbacks = callbacks;
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      Boolean(
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
      )
    );
  }

  isListening(): boolean {
    return this.listening;
  }

  toggle() {
    if (this.listening) {
      this.stop();
    } else {
      this.start();
    }
  }

  start() {
    if (this.listening) return;

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition })
        .webkitSpeechRecognition;

    if (!SpeechCtor) {
      this.callbacks.onError(
        'Reconhecimento de voz não suportado neste navegador. Use o campo de texto abaixo.',
      );
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = 'pt-BR';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      this.listening = true;
      this.callbacks.onListeningChange(true);
    };

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript ?? '';
        if (event.results[i].isFinal) {
          finalStr += transcript;
        } else {
          interim += transcript;
        }
      }
      if (interim) this.callbacks.onInterimTranscript(interim);
      if (finalStr.trim()) {
        this.callbacks.onFinalTranscript(finalStr.trim());
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEvent) => {
      this.listening = false;
      this.callbacks.onListeningChange(false);
      if (event.error === 'not-allowed') {
        this.callbacks.onError('Permissão do microfone negada.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.callbacks.onError(`Erro de voz: ${event.error}`);
      }
    };

    rec.onend = () => {
      this.listening = false;
      this.callbacks.onListeningChange(false);
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.listening = false;
      this.callbacks.onListeningChange(false);
    }
  }

  stop() {
    this.recognition?.stop();
    this.listening = false;
    this.callbacks.onListeningChange(false);
  }
}
