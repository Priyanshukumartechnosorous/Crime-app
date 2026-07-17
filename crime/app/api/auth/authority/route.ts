export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { key } = await request.json();
    const secretKey = process.env.AUTHORITY_SECRET_KEY;

    if (!secretKey) {
      return Response.json({ ok: false, error: 'Server not configured' }, { status: 500 });
    }

    if (key === secretKey) {
      return Response.json({ ok: true });
    }

    return Response.json({ ok: false, error: 'Invalid access key' }, { status: 401 });
  } catch {
    return Response.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
}
