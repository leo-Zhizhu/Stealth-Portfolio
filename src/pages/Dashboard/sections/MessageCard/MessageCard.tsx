import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Ellipsis, Grid2x2, Mic, Square, SquareTerminal, X } from 'lucide-react';
import { inbox, messageLimit } from '../../../../data/contact';
import { deliver } from './delivery';
import { useDictation } from './useDictation';
import { VoiceWave } from './VoiceWave';
import './MessageCard.css';

export function MessageCard() {
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  const [delivery, setDelivery] = useState<'idle' | 'checking' | 'sending'>('idle');
  const sending = delivery !== 'idle';
  const [ascii, setAscii] = useState(false);
  const [consent, setConsent] = useState<'new' | 'asking' | 'accepted'>('new');
  const [language, setLanguage] = useState(navigator.language || 'en-US');
  const [expanded, setExpanded] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const { session, start, stop } = useDictation((text, status) => {
    setDraft(text);
    setNotice(status);
    if (status) setConsent('new');
  });

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (expanded) modal.current?.showModal();
  }, [expanded]);

  const recording = !!session;
  // A viewport change must never hide a live microphone.
  useEffect(() => {
    if (!recording || expanded) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) stop();
    });
    observer.observe(opener.current!);
    return () => observer.disconnect();
  }, [expanded, recording, stop]);

  function clearNotice() {
    setFailed(false);
    setNotice('');
  }

  function dictate() {
    clearNotice();
    if (consent === 'new') return setConsent('asking');
    setConsent('accepted');
    void start(draft, language);
  }

  function cancelVerification() {
    if (delivery !== 'checking') return;
    request.current?.abort();
    request.current = null;
    setDelivery('idle');
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || request.current || session || !widget.current) return;
    const controller = new AbortController();
    request.current = controller;
    clearNotice();
    setDelivery('checking');
    const result = await deliver(draft.trim(), reply.trim(), widget.current, controller.signal,
      () => setDelivery('sending'));
    if (controller.signal.aborted) return;
    request.current = null;
    setDelivery('idle');
    if (result === 'sent' || result === 'preview') {
      setDraft('');
      setReply('');
      setNotice(result === 'sent' ? 'Message sent. Thank you!' : 'Preview only. Email simulated.');
    } else {
      setFailed(true);
      setNotice(result);
    }
  }

  const thinking = session?.phase === 'finishing';
  const elapsed = session && `${Math.floor(session.seconds / 60)}:${String(session.seconds % 60).padStart(2, '0')}`;
  const body = failed ? new URLSearchParams({ subject: 'Portfolio message', body: draft }).toString().replaceAll('+', '%20') : '';
  const mailto = `mailto:${inbox}?${body}`;
  const waveform = ascii ? 'Use dot wave' : 'Use ASCII wave';
  const form = (
    <form className="message-card" aria-label="Message Leo" onSubmit={send}>
      {consent === 'asking' ? (
        <div className="message-prompt">
          <p>Your browser may send audio to its speech service. Leo receives only the text you send.</p>
          <div>
            <select aria-label="Dictation language" value={language} onChange={e => setLanguage(e.target.value)}>
              <option value="en-US">English</option>
              <option value="zh-CN">中文</option>
              {navigator.language && !['en-US', 'zh-CN'].includes(navigator.language) &&
                <option value={navigator.language}>{navigator.language}</option>}
            </select>
            <button type="button" onClick={() => setConsent('new')}>Cancel</button>
            <button type="button" onClick={dictate}>Start dictation</button>
          </div>
        </div>
      ) : session ? (
        <>
          <VoiceWave draft={draft} text={session.text} ascii={ascii} analyser={session.analyser} finishing={thinking} />
          {!session.text && <span className="voice-placeholder">
            {session.phase === 'starting' ? 'Allow microphone access…' : 'Listening…'}
          </span>}
          <span className="voice-clock" role="status">{thinking ? 'thinking' : elapsed}</span>
          <div className="message-controls">
            <button className="wave-toggle" type="button" title={waveform} aria-label={waveform}
              onClick={() => setAscii(!ascii)}>
              {ascii ? <Grid2x2 size={16} /> : <SquareTerminal size={17} />}
            </button>
            <button className="message-circle" type="button" aria-label="Stop dictation" autoFocus
              title="Stop dictation" disabled={thinking} onClick={stop}>
              {thinking ? <Ellipsis size={20} /> : <Square fill="currentColor" size={12} />}
            </button>
          </div>
        </>
      ) : (
        <>
          <textarea aria-label="Message for Leo" placeholder="Leave a message for Leo…"
            value={draft} maxLength={messageLimit} required disabled={sending}
            onChange={event => { setDraft(event.target.value); clearNotice(); }} />
          <div className="message-controls">
            {notice || sending ? (
              <span className="message-notice" role="status">
                {delivery === 'checking' ? 'Verifying…' : sending ? 'Sending…' : notice}
                {failed && <> <a href={mailto}>Open email app</a></>}
              </span>
            ) : draft.length > 0 ? (
              <input type="email" autoComplete="email" placeholder="Your email (optional)"
                aria-label="Your email for a reply (optional)" maxLength={254}
                value={reply} onChange={event => setReply(event.target.value)} />
            ) : <span />}
            {draft.length >= messageLimit - 100 && !notice && !sending &&
              <small>{messageLimit - draft.length} left</small>}
            {!sending && <button type="button" className="message-circle" title="Dictate a message"
              aria-label="Dictate a message" disabled={draft.length >= messageLimit} onClick={dictate}>
              <Mic size={20} strokeWidth={1.8} />
            </button>}
            {delivery === 'checking' ? (
              <button key="cancel" className="message-circle" type="button" aria-label="Cancel verification"
                title="Cancel verification" onClick={event => { event.preventDefault(); cancelVerification(); }}><X size={19} /></button>
            ) : draft.trim() && <button key="send" className="message-circle message-send" type="submit"
              title="Send message" aria-label="Send message" disabled={sending}>
              {sending ? <Ellipsis size={20} /> : <ArrowUp size={22} />}
            </button>}
          </div>
          <div className="message-verification" ref={widget} />
        </>
      )}
    </form>
  );

  return (
    <section id="message" aria-label="Contact Leo">
      <button type="button" className="message-open" ref={opener} onClick={() => setExpanded(true)}
        disabled={sending} aria-haspopup="dialog">Message <Mic size={19} /></button>
      {expanded ? (
        <dialog ref={modal} aria-label="Message Leo" onCancel={event => {
          if (delivery === 'sending') event.preventDefault();
          else cancelVerification();
        }} onClose={() => { stop(); setExpanded(false); }}>
          <button type="button" className="message-circle message-close" aria-label="Close message"
            disabled={delivery === 'sending'} onClick={() => { cancelVerification(); modal.current?.close(); }}>
            <X size={19} />
          </button>
          {form}
        </dialog>
      ) : form}
    </section>
  );
}
