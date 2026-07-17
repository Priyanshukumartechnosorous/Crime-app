import { NextResponse } from 'next/server';

// In-memory store for demo (In production, use Redis or a temp table)
const otpStore = new Map<string, { otp: string, expires: number }>();

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    // Mock OTP generation (e.g., 123456)
    const otp = '123456';
    const expires = Date.now() + 5 * 60 * 1000; // 5 mins

    // Simple hash for phone (not secure for real use, but fine for demo)
    const hashedPhone = Buffer.from(phone).toString('base64');
    otpStore.set(hashedPhone, { otp, expires });

    console.log(`[SafeMap] OTP for ${phone}: ${otp}`);

    return NextResponse.json({ 
      message: 'OTP sent (Demo: use 123456)',
      hashedPhone 
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
