import { useState } from 'preact/hooks';
import { CONTACT_EMAIL, sendContact, TOPICS, type ContactResult, type Topic } from '../../data/contact';
import { account, displayName } from '../../state/auth';
import { t, tx } from '../../i18n';
import { InfoPage } from './InfoPage';

export function Contact() {
  const [name, setName] = useState(displayName.value);
  const [email, setEmail] = useState(account.value?.email ?? '');
  const [topic, setTopic] = useState<Topic>('question');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ContactResult | null>(null);

  const submit = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    const r = await sendContact({ name, email, topic, body });
    setBusy(false);
    setResult(r);
    if (r === 'sent') setBody('');
  };

  return (
    <InfoPage id="contact" colour="var(--sky)">
      <div class="cgrid2">
        <form class="card addf one" id="ctForm" onSubmit={submit} noValidate>
          <label>
            {t('pages.contact.name')}
            <input
              id="ctName"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onInput={(e) => setName(e.currentTarget.value)}
            />
          </label>
          <label>
            {t('pages.contact.email')}
            <input
              id="ctEmail"
              type="email"
              autoComplete="email"
              required
              value={email}
              onInput={(e) => setEmail(e.currentTarget.value)}
            />
          </label>
          <label>
            {t('pages.contact.topic')}
            <select id="ctTopic" value={topic} onChange={(e) => setTopic(e.currentTarget.value as Topic)}>
              {TOPICS.map((x) => (
                <option key={x} value={x}>
                  {tx(`pages.contact.topics.${x}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('pages.contact.message')}
            <textarea
              id="ctBody"
              required
              minLength={10}
              maxLength={4000}
              rows={6}
              value={body}
              onInput={(e) => setBody(e.currentTarget.value)}
            />
          </label>
          <button class="btn p" id="ctSend" type="submit" disabled={busy}>
            {busy ? t('pages.contact.sending') : t('pages.contact.send')}
          </button>
          {result && (
            <p class={`note ${result === 'sent' || result === 'mail' ? 'ok' : ''}`} id="ctResult" role="status">
              {tx(`pages.contact.result.${result}`, { email: CONTACT_EMAIL })}
            </p>
          )}
        </form>
        <div class="card" id="ctOther">
          <h3>{t('pages.contact.otherTitle')}</h3>
          <p>
            {t('pages.contact.emailUs')} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
          <p>{t('pages.contact.rights')}</p>
          <p class="mu sm">{t('pages.contact.reply')}</p>
        </div>
      </div>
    </InfoPage>
  );
}
