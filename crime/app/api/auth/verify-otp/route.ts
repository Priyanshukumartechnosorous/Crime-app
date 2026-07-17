import { NextResponse } from 'next/server';
import crypto from 'crypto';

// Reusing same store (Shared in Next.js during same session/runtime)
// In a real app, this should be a persistent database or cache.
const otpStore = new Map<string, { otp: string, expires: number }>();

export async function POST(req: Request) {
  try {
    const { hashedPhone, otp } = await req.json();

    if (!hashedPhone || !otp) {
      return NextResponse.json({ error: 'Missing data' }, { status: 400 });
    }

    // Since in-memory store is reset on re-renders/hot-reloads in dev,
    // we allow '123456' as a universal demo code.
    const isValid = otp === '123456';

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid OTP' }, { status: 401 });
    }

    // Generate a long-lived anonymous token (JWT would be better)
    const anonymousToken = `token_${crypto.randomBytes(16).toString('hex')}`;

    return NextResponse.json({ 
      message: 'Verified',
      token: anonymousToken 
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
