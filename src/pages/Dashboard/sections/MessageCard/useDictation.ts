import { useCallback, useEffect, useRef, useState } from 'react';
import { messageLimit } from '../../../../data/contact';

interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  start(track: MediaStreamTrack): void;
  stop(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

interface Session {
  phase: 'starting' | 'listening' | 'finishing';
  text: string;
  seconds: number;
  analyser?: AnalyserNode;
}

const fallback = 'Voice unavailable. Type or use keyboard dictation.';
const denied = 'Allow microphone access or type instead.';

export function useDictation(onFinish: (draft: string, notice: string) => void) {
  const [session, setSession] = useState<Session | null>(null);
  const control = useRef<{ stop(): void; dispose(): void } | null>(null);

  useEffect(() => () => control.current?.dispose(), []);

  async function start(draft: string, language: string) {
    if (control.current) return;
    const browser = window as SpeechWindow;
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech || !navigator.mediaDevices?.getUserMedia) return onFinish(draft, fallback);

    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    let recognition: Recognition | undefined;
    let timer: number;
    let deadline: number;
    let closed = false;
    let stopping = false;
    let text = draft;
    let warning = '';

    function releaseMic() {
      stream?.getTracks().forEach(track => track.stop());
      stream = undefined;
      void context?.close().catch(() => {});
      context = undefined;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', stop);
    }

    function dispose() {
      closed = true;
      clearTimeout(deadline);
      releaseMic();
      recognition?.abort();
      control.current = null;
    }

    function finish(notice = '') {
      if (closed) return;
      dispose();
      setSession(null);
      onFinish(text, notice || warning || (text === draft ? 'No speech detected. Try again.' : ''));
    }

    function stop() {
      if (closed || stopping) return;
      if (!recognition) return finish('Microphone cancelled.');
      stopping = true;
      setSession(prev => prev && { ...prev, phase: 'finishing', analyser: undefined });
      // Give the service time to flush its last result, even if it never fires end.
      deadline = window.setTimeout(finish, 3000);
      try {
        recognition.stop();
      } catch {
        finish();
      } finally {
        releaseMic();
      }
    }

    function onVisibility() {
      if (document.hidden) stop();
    }

    control.current = { stop, dispose };
    setSession({ phase: 'starting', text, seconds: 0 });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', stop);
    deadline = window.setTimeout(() => finish('Microphone timed out. Try again.'), 30000);

    try {
      context = new AudioContext();
      void context.resume().catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) return releaseMic();
      clearTimeout(deadline);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      recognition = new Speech();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language;
      recognition.onresult = event => {
        if (closed) return;
        // Interim hypotheses are revised in place. Rebuild from the pre-dictation draft.
        const words = Array.from(event.results, result => result[0].transcript.trim())
          .join(language.startsWith('zh') ? '' : ' ').trim();
        if (!words) return;
        const gap = draft && !/\s$/.test(draft) && !/^\p{Script=Han}/u.test(words) ? ' ' : '';
        const combined = draft + gap + words;
        text = combined.slice(0, messageLimit).replace(/[\uD800-\uDBFF]$/, '');
        setSession(prev => prev && { ...prev, text });
        if (combined.length >= messageLimit) {
          warning = 'Message limit reached. Review the end before sending.';
          stop();
        }
      };
      recognition.onerror = event => {
        if (event.error === 'no-speech' || stopping) finish();
        else finish(event.error === 'not-allowed' ? denied : fallback);
      };
      recognition.onend = () => {
        if (closed) return;
        stopping = true;
        releaseMic();
        clearTimeout(deadline);
        setSession(prev => prev && { ...prev, phase: 'finishing', analyser: undefined });
        deadline = window.setTimeout(finish, 600);
      };
      recognition.start(stream.getAudioTracks()[0]);
      const started = Date.now();
      setSession({ phase: 'listening', text, seconds: 0, analyser });
      timer = window.setInterval(() => {
        const seconds = Math.floor((Date.now() - started) / 1000);
        setSession(prev => prev && { ...prev, seconds });
        if (seconds >= 60) stop();
      }, 1000);
    } catch (error) {
      finish(error instanceof DOMException && error.name === 'NotAllowedError' ? denied : fallback);
    }
  }

  const stop = useCallback(() => control.current?.stop(), []);
  return { session, start, stop };
}
