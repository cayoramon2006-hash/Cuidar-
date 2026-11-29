// Ditado por voz (nível 2). Usa a biblioteca expo-speech-recognition, que é nativa:
// NÃO existe no Expo Go. Por isso ela é carregada só quando o hook roda e, se não estiver
// disponível (Expo Go, navegador sem suporte, aparelho sem serviço de voz), `supported` fica falso
// e a tela cai de volta para digitar (ou para o ditado do teclado).
import { useCallback, useEffect, useRef, useState } from 'react';

type Lib = typeof import('expo-speech-recognition');
type Mod = Lib['ExpoSpeechRecognitionModule'];

function loadModule(): Mod | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('expo-speech-recognition') as Lib).ExpoSpeechRecognitionModule ?? null;
  } catch {
    return null;
  }
}

const MESSAGES: Record<string, string | null> = {
  aborted: null,
  'not-allowed': 'O microfone não foi liberado. Ative a permissão nas configurações do aparelho ou digite o texto.',
  'no-speech': 'Não ouvimos nada. Toque em "Tocar para falar" e tente de novo.',
  'language-not-supported': 'O reconhecimento de voz em português não está disponível neste aparelho. Você pode digitar.',
  network: 'Sem internet para reconhecer a voz. Você pode digitar.',
  'service-not-allowed': 'O reconhecimento de voz não está disponível agora. Você pode digitar.',
  'audio-capture': 'Não foi possível usar o microfone.',
};

export function useSpeechToText(onText: (text: string) => void) {
  const moduleRef = useRef<Mod | null>(null);
  const baseRef = useRef('');
  const startTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearStartTimer = () => {
    if (startTimer.current) clearTimeout(startTimer.current);
    startTimer.current = null;
  };
  const onTextRef = useRef(onText);

  // mantém sempre a versão mais recente do callback (sem recriar os ouvintes do reconhecimento)
  useEffect(() => {
    onTextRef.current = onText;
  });

  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const mod = loadModule();
    moduleRef.current = mod;
    if (!mod) return;

    let available = false;
    try {
      available = mod.isRecognitionAvailable();
    } catch {
      available = false;
    }
    // sincroniza com um sistema externo (módulo nativo): só dá para saber depois de montar
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(available);

    const subscriptions = [
      mod.addListener('start', () => {
        clearStartTimer();
        setListening(true);
      }),
      mod.addListener('end', () => setListening(false)),
      mod.addListener('result', (event) => {
        const transcript = event.results?.[0]?.transcript?.trim();
        if (!transcript) return;
        // cada evento traz a fala inteira até agora: acrescentamos ao que já estava escrito
        const base = baseRef.current;
        onTextRef.current(base ? `${base} ${transcript}` : transcript);
      }),
      mod.addListener('error', (event) => {
        clearStartTimer();
        setListening(false);
        const message = event.error in MESSAGES ? MESSAGES[event.error] : 'Não foi possível reconhecer a voz. Você pode digitar.';
        setError(message);
      }),
    ];

    return () => {
      clearStartTimer();
      subscriptions.forEach((s) => s.remove());
      try {
        mod.abort();
      } catch {
        // nada a fazer
      }
    };
  }, []);

  const start = useCallback(async (currentText: string) => {
    const mod = moduleRef.current;
    if (!mod) return;
    setError(null);

    try {
      const permission = await mod.requestPermissionsAsync();
      if (!permission.granted) {
        setError(MESSAGES['not-allowed']);
        return;
      }
      baseRef.current = currentText.trim();
      mod.start({ lang: 'pt-BR', interimResults: true, continuous: false, addsPunctuation: true });
      // Se o serviço de voz não responder (ex.: navegador sem microfone), avisa em vez de ficar mudo.
      clearStartTimer();
      startTimer.current = setTimeout(() => {
        setError('Não foi possível iniciar a voz agora. Você pode digitar ou usar o microfone do teclado.');
      }, 5000);
    } catch {
      setError('Não foi possível iniciar o reconhecimento de voz. Você pode digitar.');
    }
  }, []);

  const stop = useCallback(() => {
    try {
      moduleRef.current?.stop();
    } catch {
      setListening(false);
    }
  }, []);

  return { supported, listening, error, start, stop };
}
