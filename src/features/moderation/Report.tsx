import { signal } from '@preact/signals';
import { useState } from 'preact/hooks';
import type { ReportReason, ReportTarget } from '../../data/adapter';
import { library } from '../../data/library';
import { t, tx } from '../../i18n';
import { openSignIn } from '../../state/ui';
import { toast } from '../../ui/feedback';
import { Modal } from '../../ui/Modal';

const REASONS: ReportReason[] = ['copyright', 'wrong_chords', 'spam', 'offensive', 'personal_info', 'other'];

interface ReportRequest {
  target: ReportTarget;
  id: string;
  title: string;
}
const reportReq = signal<ReportRequest | null>(null);
export const openReport = (r: ReportRequest) => (reportReq.value = r);
const close = () => (reportReq.value = null);

/** "Report" button for shared content (only when there is a shared library). */
export function ReportButton({ target, id, title, compact = false }: ReportRequest & { compact?: boolean }) {
  if (library.status.value !== 'online') return null;
  return (
    <button
      class="btn s"
      data-report={id}
      aria-label={t('report.buttonLabel', { title })}
      title={t('report.button')}
      onClick={() => openReport({ target, id, title })}
    >
      ⚑{compact ? '' : ` ${t('report.button')}`}
    </button>
  );
}

export function ReportDialog() {
  const req = reportReq.value;
  const [reason, setReason] = useState<ReportReason>('copyright');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (e?: Event): Promise<void> => {
    e?.preventDefault();
    if (!req) return;
    setBusy(true);
    const r = await library.report(req.target, req.id, reason, details.trim());
    setBusy(false);
    if (r === 'signin') {
      close();
      return void openSignIn({ reason: 'report', onDone: () => openReport(req) });
    }
    if (r === 'ok') {
      close();
      setDetails('');
      toast(t('report.thanks'));
    } else toast(r === 'limited' ? t('report.limited') : t('report.failed'));
  };
  return (
    <Modal id="reportDlg" open={!!req} onClose={close} labelledBy="repTitle" closeOnBackdrop>
      <form class="reportf" onSubmit={send}>
        <h2 id="repTitle" style="font-size:28px;margin:0">
          {t('report.title')}
        </h2>
        <p class="mu sm" style="margin:0">
          {req?.title}
        </p>
        <fieldset style="border:0;padding:0;margin:0">
          <legend class="sm" style="font-weight:900">
            {t('report.why')}
          </legend>
          {REASONS.map((r) => (
            <label class="opt" key={r}>
              <input type="radio" name="repReason" value={r} checked={reason === r} onChange={() => setReason(r)} />
              {tx(`report.reasons.${r}`)}
            </label>
          ))}
        </fieldset>
        <label class="sm" style="font-weight:900;display:flex;flex-direction:column;gap:5px">
          {t('report.details')}
          <textarea
            id="repDetails"
            maxLength={500}
            rows={3}
            style="min-height:90px;font-family:inherit"
            value={details}
            placeholder={t('report.detailsPh')}
            onInput={(e) => setDetails(e.currentTarget.value)}
          />
        </label>
        <p class="sm mu" style="margin:0">
          {t('report.takedown')}
        </p>
        <div class="row">
          <button class="btn p" id="repSend" type="submit" disabled={busy}>
            {t('report.send')}
          </button>
          <button class="btn" type="button" onClick={close}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
