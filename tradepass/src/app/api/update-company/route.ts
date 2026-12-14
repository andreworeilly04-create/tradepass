import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const { uid, companyName } = body as {
      uid?: unknown;
      companyName?: unknown;
    };

    if (typeof uid !== 'string' || !uid.trim()) {
      return NextResponse.json(
        { error: 'Missing required user ID (uid).' },
        { status: 400 }
      );
    }

    if (typeof companyName !== 'string' || !companyName.trim()) {
      return NextResponse.json(
        { error: 'Company name is required.' },
        { status: 400 }
      );
    }

    const trimmedName = companyName.trim();

    await adminDb.collection('users').doc(uid.trim()).set(
      {
        companyName: trimmedName,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return NextResponse.json({
      success: true,
      companyName: trimmedName,
    });
  } catch (err: any) {
    console.error('Update Company API Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to update company name.' },
      { status: 500 }
    );
  }
}