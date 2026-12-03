import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, MessageSquare, Send, X } from 'lucide-react';
import { TRACTATE_BY_SLUG } from '../services/offlineStore';

export const FEEDBACK_EMAIL = 'ishapcha770@gmail.com';

type FeedbackTopic = 'Suggestion' | 'Bug / Typo' | 'Torah Source' | 'General';

const TOPICS: FeedbackTopic[] = ['Suggestion', 'Bug / Typo', 'Torah Source', 'General'];

interface FeedbackModalProps {
  open: boolean;
  currentSlug: string;
  currentChapter: number;
  currentMishnah: number;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  currentSlug,
  currentChapter,
  currentMishnah,
  onClose,
}) => {
  const [topic, setTopic] = useState<FeedbackTopic>('Suggestion');
  const [name, setName] = useState('');
  const [replyEmail, setReplyEmail] = useState('');
  const [message, setMessage] = useState('');
  const [includeLocation, setIncludeLocation] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const messageRef = useRef<HTMLTextAreaElement | null>(null);
  const mailtoAnchorRef = useRef<HTMLAnchorElement | null>(null);

  const tractate = TRACTATE_BY_SLUG[currentSlug];
  const locationLabel = `${tractate?.name ?? currentSlug} ${currentChapter}:${currentMishnah}`;

  useEffect(() => {
    if (!open) return;
    if (window.innerWidth >= 640) {
      requestAnimationFrame(() => messageRef.current?.focus());
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const { subject, body, mailtoHref, gmailHref } = useMemo(() => {
    const subj = `[Seder Mishnah · ${topic}]${
      includeLocation ? ` ${locationLabel}` : ''
    }`;

    const lines: string[] = [];
    lines.push(message.trim() || '(Write your feedback here)');
    lines.push('');
    lines.push('---');
    lines.push(`Topic: ${topic}`);
    if (name.trim()) lines.push(`Name: ${name.trim()}`);
    if (replyEmail.trim()) lines.push(`Reply-To: ${replyEmail.trim()}`);
    if (includeLocation) lines.push(`Study Location: ${locationLabel}`);

    const fullBody = lines.join('\n');
    const encodedSubj = encodeURIComponent(subj);
    const encodedBody = encodeURIComponent(fullBody);

    return {
      subject: subj,
      body: fullBody,
      mailtoHref: `mailto:${FEEDBACK_EMAIL}?subject=${encodedSubj}&body=${encodedBody}`,
      gmailHref: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
        FEEDBACK_EMAIL
      )}&su=${encodedSubj}&body=${encodedBody}`,
    };
  }, [topic, name, replyEmail, message, includeLocation, locationLabel]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyFullMessage = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${FEEDBACK_EMAIL}\nSubject: ${subject}\n\n${body}`);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    mailtoAnchorRef.current?.click();
    setSubmitted(true);
  };

  const handleReset = () => {
    setMessage('');
    setSubmitted(false);
    requestAnimationFrame(() => messageRef.current?.focus());
  };

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-xl bg-app-canvas border-t sm:border border-app-hairline shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0">
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-4 pb-3 border-b border-app-hairline flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-4 h-4 text-app-accent shrink-0" />
            <h2
              id="feedback-modal-title"
              className="font-editorial text-lg font-semibold text-app-ink truncate"
            >
              Send Feedback
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 flex items-center justify-center rounded-md text-stone-500 hover:text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
            aria-label="Close feedback form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden anchor used to trigger mailto without window.open */}
        <a ref={mailtoAnchorRef} href={mailtoHref} className="hidden" aria-hidden="true">
          Email Feedback
        </a>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Direct Email Address Strip */}
          <div className="p-3.5 rounded-md bg-app-surface border border-app-hairline flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Mail className="w-4 h-4 text-app-accent shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-stone-500 dark:text-stone-400">Direct email</p>
                <a
                  href={`mailto:${FEEDBACK_EMAIL}`}
                  className="text-xs font-medium text-app-ink hover:text-app-accent hover:underline truncate block"
                >
                  {FEEDBACK_EMAIL}
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md border border-app-hairline bg-app-canvas text-app-secondary hover:text-app-ink hover:border-app-accent inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5 text-app-accent" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {submitted ? (
            <div className="py-4 space-y-4">
              <div className="p-4 rounded-md bg-app-surface border border-app-hairline space-y-2">
                <p className="font-editorial text-base font-semibold text-app-ink">
                  Ready to Send to {FEEDBACK_EMAIL}
                </p>
                <p className="text-xs text-app-secondary leading-relaxed">
                  Your default email app has been opened with your message pre-filled. If you use
                  Gmail in your browser or prefer to paste it manually, choose an option below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={gmailHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] sm:min-h-0 flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors whitespace-nowrap"
                >
                  <span>Compose in Gmail</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyFullMessage}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-app-accent cursor-pointer whitespace-nowrap"
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-app-accent" />
                      <span>Message Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Message</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-app-hairline text-xs">
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-app-accent hover:underline cursor-pointer"
                >
                  Write another message
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-stone-500 hover:text-app-ink cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Topic Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-app-secondary block">Topic</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(t)}
                      className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        topic === t
                          ? 'bg-app-accent border-transparent'
                          : 'bg-app-surface border-app-hairline text-app-secondary hover:border-app-accent'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Name & Reply Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="feedback-name"
                    className="text-xs font-medium text-app-secondary block"
                  >
                    Name (optional)
                  </label>
                  <input
                    id="feedback-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-base sm:text-sm rounded-md bg-app-surface border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="feedback-email"
                    className="text-xs font-medium text-app-secondary block"
                  >
                    Your Email (optional)
                  </label>
                  <input
                    id="feedback-email"
                    type="email"
                    value={replyEmail}
                    onChange={(e) => setReplyEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-base sm:text-sm rounded-md bg-app-surface border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                  />
                </div>
              </div>

              {/* Feedback Message */}
              <div className="space-y-1">
                <label
                  htmlFor="feedback-message"
                  className="text-xs font-medium text-app-secondary block"
                >
                  Message
                </label>
                <textarea
                  ref={messageRef}
                  id="feedback-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share a feature idea, report a typo in a Mishnah, or suggest a Torah source…"
                  className="w-full px-3 py-2 text-base sm:text-sm rounded-md bg-app-surface border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent resize-y leading-relaxed"
                />
              </div>

              {/* Include Current Mishnah Context */}
              <label className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLocation}
                  onChange={(e) => setIncludeLocation(e.target.checked)}
                  className="rounded border-stone-300"
                />
                <span>
                  Include current study location (
                  <span className="font-medium text-app-ink tabular-nums">{locationLabel}</span>)
                </span>
              </label>

              {/* Actions */}
              <div className="pt-2 border-t border-app-hairline flex flex-wrap items-center justify-between gap-2">
                <a
                  href={gmailHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:text-app-ink hover:border-app-accent transition-colors whitespace-nowrap"
                >
                  <span>Open in Gmail</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent disabled:opacity-45 transition-colors active:scale-[0.98] cursor-pointer disabled:cursor-default whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Feedback</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
