import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { Resend } from 'resend';

export const dynamic = 'force-dynamic';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ||
  'TradePass Compliance <alerts@tradepasscheck.com>';

const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || 'America/New_York';

const ALL_EXPIRATION_MILESTONES = [30, 15, 7, 1];

interface NormalizedCertificate {
  label: string;
  certNumber: string;
  expDateRaw: unknown;
}

interface ExpiringWorkerItem {
  name: string;
  cardType: string;
  certNumber: string;
  expDate: string;
}

function getSafeTimeZone(userData: FirebaseFirestore.DocumentData): string {
  const candidate =
    typeof userData.timeZone === 'string' && userData.timeZone.trim()
      ? userData.timeZone.trim()
      : typeof userData.timezone === 'string' && userData.timezone.trim()
      ? userData.timezone.trim()
      : DEFAULT_TIMEZONE;

  try {
    Intl.DateTimeFormat(undefined, { timeZone: candidate });
    return candidate;
  } catch {
    return 'America/New_York';
  }
}

function getStartOfDayInTimeZone(date: Date, timeZone: string): Date {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);

  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

function normalizeDateInput(raw: unknown): string | Date | null {
  if (!raw) return null;
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'toDate' in raw &&
    typeof (raw as { toDate?: unknown }).toDate === 'function'
  ) {
    return (raw as { toDate: () => Date }).toDate();
  }
  if (raw instanceof Date || typeof raw === 'string') {
    return raw;
  }
  return String(raw);
}

function parseLocalDate(rawInput: unknown, timeZone: string): Date | null {
  const normalized = normalizeDateInput(rawInput);
  if (!normalized) return null;

  if (normalized instanceof Date) {
    if (Number.isNaN(normalized.getTime())) return null;
    return getStartOfDayInTimeZone(normalized, timeZone);
  }

  const trimmed = normalized.trim();
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1]);
    const month = Number(isoDateMatch[2]) - 1;
    const day = Number(isoDateMatch[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }

  const slashDateMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (slashDateMatch) {
    const month = Number(slashDateMatch[1]) - 1;
    const day = Number(slashDateMatch[2]);
    const year = Number(slashDateMatch[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return getStartOfDayInTimeZone(parsed, timeZone);
}

function formatExpDateForEmail(rawInput: unknown, timeZone: string): string {
  const normalized = normalizeDateInput(rawInput);
  if (typeof normalized === 'string') {
    const trimmed = normalized.trim();
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) {
      return `${parseInt(isoMatch[2], 10)}/${parseInt(isoMatch[3], 10)}/${isoMatch[1]}`;
    }
  }

  const parsedDate = parseLocalDate(rawInput, timeZone);
  if (parsedDate) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    }).format(parsedDate);
  }

  return rawInput ? String(rawInput) : 'N/A';
}

function getWorkerCertificates(
  worker: FirebaseFirestore.DocumentData
): NormalizedCertificate[] {
  if (Array.isArray(worker.certificates) && worker.certificates.length > 0) {
    return worker.certificates.map((cert: any, idx: number) => ({
      label:
        (typeof cert?.label === 'string' && cert.label.trim()) ||
        (typeof cert?.name === 'string' && cert.name.trim()) ||
        (typeof cert?.type === 'string' && cert.type.trim()) ||
        `Certificate #${idx + 1}`,
      certNumber:
        typeof cert?.certNumber === 'string'
          ? cert.certNumber.trim()
          : typeof cert?.number === 'string'
          ? cert.number.trim()
          : '',
      expDateRaw:
        cert?.expDate ??
        cert?.expirationDate ??
        cert?.expiresAt ??
        cert?.expiryDate,
    }));
  }

  const fallbackExp =
    worker.oshaExpDate ??
    worker.expDate ??
    worker.expirationDate ??
    worker.expiresAt;

  if (fallbackExp) {
    const legacyCertNum =
      typeof worker.oshaCertNumber === 'string' &&
      worker.oshaCertNumber.trim() &&
      worker.oshaCertNumber.trim() !== 'N/A'
        ? worker.oshaCertNumber.trim()
        : '';

    return [
      {
        label:
          typeof worker.cardType === 'string' && worker.cardType.trim()
            ? worker.cardType.trim()
            : 'Primary Credential',
        certNumber: legacyCertNum,
        expDateRaw: fallbackExp,
      },
    ];
  }

  return [];
}

function getAllowedMilestones(_userData: FirebaseFirestore.DocumentData): number[] {
  return ALL_EXPIRATION_MILESTONES;
}

async function getCompanyRecipients(
  userId: string,
  userData: FirebaseFirestore.DocumentData,
  allUserDocs: FirebaseFirestore.QueryDocumentSnapshot[]
): Promise<string[]> {
  const recipientSet = new Set<string>();

  const addEmail = (val: unknown) => {
    if (typeof val === 'string') {
      const cleaned = val.trim().toLowerCase();
      if (cleaned && cleaned.includes('@')) {
        recipientSet.add(cleaned);
      }
    }
  };

  addEmail(userData.email);
  addEmail(userData.foremanEmail);
  if (Array.isArray(userData.foremanEmails)) {
    userData.foremanEmails.forEach(addEmail);
  }

  const [membersSnap, foremenSnap] = await Promise.all([
    adminDb.collection('users').doc(userId).collection('members').get(),
    adminDb.collection('users').doc(userId).collection('foremen').get(),
  ]);

  membersSnap.forEach((doc) => addEmail(doc.data().email));
  foremenSnap.forEach((doc) => addEmail(doc.data().email));

  for (const otherDoc of allUserDocs) {
    if (otherDoc.id === userId) continue;
    const other = otherDoc.data();
    if (
      other.ownerId === userId ||
      other.companyId === userId ||
      other.adminId === userId ||
      other.parentUserId === userId
    ) {
      addEmail(other.email);
    }
  }

  if (recipientSet.size === 0) {
    try {
      const authUser = await getAuth().getUser(userId);
      addEmail(authUser.email);
    } catch {
      // User may not exist in Firebase Auth
    }
  }

  return Array.from(recipientSet);
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (
    !process.env.CRON_SECRET ||
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const usersSnapshot = await adminDb.collection('users').get();
    let emailsSent = 0;
    const errors: string[] = [];

    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const userId = userDoc.id;
      const userEmail = userData.email;
      const companyName = userData.companyName || 'Your Company';
      const userTimeZone = getSafeTimeZone(userData);
      const today = getStartOfDayInTimeZone(now, userTimeZone);
      const allowedMilestones = getAllowedMilestones(userData);

      const recipients = await getCompanyRecipients(
        userId,
        userData,
        usersSnapshot.docs
      );

      if (recipients.length === 0) {
        console.warn(`No valid recipients found for user ${userId}`);
        continue;
      }

      const workersSnapshot = await adminDb
        .collection('users')
        .doc(userId)
        .collection('workers')
        .get();

      const expiringByMilestone: Record<number, ExpiringWorkerItem[]> = {
        30: [],
        15: [],
        7: [],
        1: [],
      };

      workersSnapshot.forEach((workerDoc) => {
        const worker = workerDoc.data();
        const certs = getWorkerCertificates(worker);

        for (const cert of certs) {
          if (!cert.expDateRaw) continue;

          const expDate = parseLocalDate(cert.expDateRaw, userTimeZone);
          if (!expDate) continue;

          const diffTime = expDate.getTime() - today.getTime();
          const daysRemaining = Math.round(diffTime / msPerDay);

          if (!allowedMilestones.includes(daysRemaining)) continue;

          expiringByMilestone[daysRemaining].push({
            name: worker.name || 'Unnamed Worker',
            cardType: cert.label,
            certNumber: cert.certNumber,
            expDate: formatExpDateForEmail(cert.expDateRaw, userTimeZone),
          });
        }
      });

      const sendAlertEmail = async (
        workers: ExpiringWorkerItem[],
        timeframeText: string,
        subjectPrefix: string,
        isUrgent = false
      ) => {
        const listHtml = workers
          .map(
            (w) =>
              `<li style="margin-bottom: 6px;"><strong>${w.name}</strong> - ${w.cardType}${
                w.certNumber ? ` (#${w.certNumber})` : ''
              } (Expires: ${w.expDate})</li>`
          )
          .join('');

        const headingText = isUrgent
          ? 'Urgent: TradePass Expiration Notice'
          : 'TradePass Expiration Reminder';

        const introText = isUrgent
          ? `This is a final reminder that the following worker certification(s) expire in <strong>${timeframeText}</strong>:`
          : `This is an automated reminder that the following worker certification(s) are scheduled to expire in <strong>${timeframeText}</strong>:`;

        for (const recipient of recipients) {
          const { error } = await resend.emails.send({
            from: FROM_EMAIL,
            to: recipient,
            subject: `${subjectPrefix} ${workers.length} worker credential(s) expiring in ${timeframeText}`,
            html: `
              <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                <h2 style="color: #1e293b; margin-top: 0;">${headingText}</h2>
                <p>Hello <strong>${companyName}</strong>,</p>
                <p>${introText}</p>
                <ul style="background-color: #f8fafc; padding: 16px 24px; border-radius: 6px; border: 1px solid #cbd5e1;">
                  ${listHtml}
                </ul>
                <p style="margin-top: 20px; font-size: 13px; color: #334155;">
                  Please sign in to TradePass${
                    userEmail ? ` (${userEmail})` : ''
                  } whenever you're ready to review and update worker certifications.
                </p>
              </div>
            `,
          });

          if (error) {
            const msg = `Resend error for ${recipient}: ${error.message}`;
            console.error(msg, error);
            errors.push(msg);
          } else {
            emailsSent++;
          }
        }
      };

      if (expiringByMilestone[30].length > 0) {
        await sendAlertEmail(
          expiringByMilestone[30],
          '30 days',
          '[AUTOMATED NOTICE - 30 DAYS]',
          false
        );
      }
      if (expiringByMilestone[15].length > 0) {
        await sendAlertEmail(
          expiringByMilestone[15],
          '15 days',
          '[AUTOMATED REMINDER - 15 DAYS]',
          false
        );
      }
      if (expiringByMilestone[7].length > 0) {
        await sendAlertEmail(
          expiringByMilestone[7],
          '7 days',
          '[REMINDER - 7 DAYS]',
          false
        );
      }
      if (expiringByMilestone[1].length > 0) {
        await sendAlertEmail(
          expiringByMilestone[1],
          '24 hours',
          '[URGENT - 1 DAY]',
          true
        );
      }
    }

    return NextResponse.json({ success: true, emailsSent, errors });
  } catch (error: any) {
    console.error('Cron job error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}