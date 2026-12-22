import { useEffect, useRef, useState } from 'preact/hooks';
import { authProviders } from '../../data/supabase';
import { demoAccounts } from '../../state/auth';
import { t, tx } from '../../i18n';
import {
  account,
  sendEmailCode,
  sendPhoneCode,
  signInWithGoogle,
  verifyEmailCode,
  verifyPhoneCode,
  type AuthResult,
} from '../../state/auth';
import { normalizePhone } from '../../state/phone';
import { closeSignIn, signIn } from '../../state/ui';
import { useDialog, useScrollLock } from '../../ui/focus';
import { Turnstile, captchaEnabled } from './Turnstile';

type Mode = 'email' | 'phone';

export function SignInSheet() {
  const req = signIn.value;
  const open = req.open && !account.value;
  const wrap = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>(authProviders.has('email') ? 'email' : 'phone');
  const [to, setTo] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [captcha, setCaptcha] = useState<string | undefined>(undefined);
  useDialog(wrap, open, closeSignIn, () => wrap.current?.querySelector<HTMLElement>('#auTo, #auCode') ?? null);
  useScrollLock(open);

  // Finish what the person was doing once they are signed in.
  const pending = useRef(req);
  pending.current = req;
  useEffect(() => {
    if (!account.value || !pending.current.open) return;
    const done = pending.current.onDone;
    closeSignIn();
    setSentTo(null);
    setCode('');
    if (done) setTimeout(done, 300);
  }, [account.value]);

  useEffect(() => {
    if (!open) {
      setMsg('');
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  const fail = (r: AuthResult) => {
    setBusy(false);
    if (!r.ok) setMsg(tx(`auth.problem.${r.problem}`));
    return r.ok;
  };

  const send = async (e?: Event) => {
    e?.preventDefault();
    setMsg('');
    const target = mode === 'email' ? to.trim().toLowerCase() : normalizePhone(to);
    if (!target) return setMsg(t('auth.problem.invalidPhone'));
    setBusy(true);
    const r = await (mode === 'email' ? sendEmailCode(target, captcha) : sendPhoneCode(target, captcha));
    if (fail(r)) {
      setDemoCode(r.ok ? (r.demoCode ?? '') : '');
      setSentTo(target);
      setCode('');
      setTimeout(() => wrap.current?.querySelector<HTMLInputElement>('#auCode')?.focus(), 50);
    }
  };

  const verify = async (e?: Event) => {
    e?.preventDefault();
    if (!sentTo) return;
    setMsg('');
    setBusy(true);
    fail(await (mode === 'email' ? verifyEmailCode(sentTo, code) : verifyPhoneCode(sentTo, code)));
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setTo('');
    setSentTo(null);
    setMsg('');
  };

  const other: Mode = mode === 'email' ? 'phone' : 'email';
  return (
    <div class="panel on" id="authPanel">
      <div class="shade" onClick={closeSignIn} />
      <div class="sheetw auth" ref={wrap} role="dialog" aria-modal="true" aria-labelledby="auTitle" tabIndex={-1}>
        <div class="ph" style="--c:var(--sky)">
          <h2 id="auTitle">{t('auth.title')}</h2>
          <button class="hb x" aria-label={t('common.close')} onClick={closeSignIn}>
            ✕
          </button>
        </div>
        <div class="pbody">
          <h3 style="margin-top:0">{tx(`auth.reason.${req.reason ?? 'account'}`)}</h3>
          <p class="mu">{t('auth.lead')}</p>

          {authProviders.has('google') && !sentTo && (
            <>
              <button
                class="btn gbtn"
                id="auGoogle"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  fail(await signInWithGoogle());
                }}
              >
                <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
                  <path
                    fill="#FFC107"
                    d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
                  />
                  <path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
                  />
                </svg>
                {t('auth.google')}
              </button>
              {(authProviders.has('email') || authProviders.has('phone')) && (
                <div class="or" aria-hidden="true">
                  <span>{t('auth.or')}</span>
                </div>
              )}
            </>
          )}

          {(authProviders.has('email') || authProviders.has('phone')) &&
            (!sentTo ? (
              <form class="addf one" onSubmit={send} noValidate>
                <label>
                  {mode === 'email' ? t('auth.email') : t('auth.phone')}
                  {mode === 'email' ? (
                    <input
                      id="auTo"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder={t('auth.emailPh')}
                      value={to}
                      onInput={(e) => setTo(e.currentTarget.value)}
                    />
                  ) : (
                    <input
                      id="auTo"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder={t('auth.phonePh')}
                      value={to}
                      onInput={(e) => setTo(e.currentTarget.value)}
                    />
                  )}
                </label>
                {captchaEnabled && <Turnstile onToken={setCaptcha} />}
                <button class="btn p" id="auSend" type="submit" disabled={busy || (captchaEnabled && !captcha)}>
                  {busy ? t('auth.sending') : t('auth.sendCode')}
                </button>
              </form>
            ) : (
              <form class="addf one" onSubmit={verify} noValidate>
                <p class="sm" role="status">
                  {demoCode
                    ? t('auth.codeDemo', { to: sentTo })
                    : mode === 'email'
                      ? t('auth.codeSentEmail', { to: sentTo })
                      : t('auth.codeSentPhone', { to: sentTo })}{' '}
                  <button type="button" class="linkbtn" onClick={() => setSentTo(null)}>
                    {t('auth.back')}
                  </button>
                </p>
                {demoCode && (
                  <p class="note" id="auDemoCode">
                    {t('auth.demoCode', { code: demoCode })}
                  </p>
                )}
                <label>
                  {t('auth.code')}
                  <input
                    id="auCode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={code}
                    onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value.replace(/\D/g, ''))}
                  />
                </label>
                <div class="row">
                  <button class="btn p" id="auVerify" type="submit" disabled={busy || code.length < 6}>
                    {busy ? t('auth.verifying') : t('auth.verify')}
                  </button>
                  <button type="button" class="btn s" disabled={busy} onClick={() => send()}>
                    {t('auth.resend')}
                  </button>
                </div>
              </form>
            ))}

          <div class="msg" id="auMsg" role="alert" style={{ display: msg ? 'block' : 'none' }}>
            {msg}
          </div>

          {authProviders.has(other) && authProviders.has(mode) && !sentTo && (
            <button class="linkbtn" id="auSwitch" onClick={() => switchMode(other)}>
              {other === 'phone' ? t('auth.usePhone') : t('auth.useEmail')}
            </button>
          )}
          {req.onSkip && (
            <div style="margin-top:16px">
              <button
                class="btn s"
                id="auSkip"
                onClick={() => {
                  const skip = req.onSkip!;
                  closeSignIn();
                  skip();
                }}
              >
                {t('auth.skip')}
              </button>
            </div>
          )}
          {demoAccounts && (
            <p class="sm mu" id="auDemo" style="margin-top:18px">
              {t('auth.demoNote')}
            </p>
          )}
          <p class="sm mu" style="margin-top:18px">
            {t('auth.privacy')}
          </p>
        </div>
      </div>
    </div>
  );
}
