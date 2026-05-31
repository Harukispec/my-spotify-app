import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const basicAuth = req.headers.get('authorization');

  // 環境変数からIDとパスワードを取得（設定されていない場合は仮の user / pass123 になる）
  const USER = process.env.BASIC_AUTH_USER || 'user';
  const PASSWORD = process.env.BASIC_AUTH_PASSWORD || 'pass123';

  if (basicAuth) {
    const authValue = basicAuth.split(' ')[1];
    // 送られてきた暗号を解読する
    const [providedUser, providedPwd] = atob(authValue).split(':');

    // IDとパスワードが一致したら画面を通す
    if (providedUser === USER && providedPwd === PASSWORD) {
      return NextResponse.next();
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
    // システムファイル（画像など）を除き、サイト全体（/）にパスワードをかける
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};