import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// ▼ ここを middleware から proxy に変更しました ▼
export function proxy(req: NextRequest) {
  const user = process.env.BASIC_AUTH_USER;
  const password = process.env.BASIC_AUTH_PASSWORD;
  const authorization = req.headers.get('authorization');
  const [scheme, encodedCredentials] = authorization?.split(' ') ?? [];

  if (user && password && scheme?.toLowerCase() === 'basic' && encodedCredentials) {
    try {
      if (atob(encodedCredentials) === `${user}:${password}`) {
        return NextResponse.next();
      }
    } catch {
      // Malformed credentials receive the same response as missing credentials.
    }
  }

  // 一致しない、または初めてアクセスした人には入力画面（ポップアップ）を出す
  return new NextResponse('認証が必要です', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Secure Area"',
    },
  });
}

// パスワードを要求するページを指定
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};