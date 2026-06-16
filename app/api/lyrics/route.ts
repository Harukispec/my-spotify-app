import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const artist = searchParams.get('artist') || '';
  const title = searchParams.get('title') || '';

  if (!artist || !title) {
    return NextResponse.json({ error: 'アーティスト名と曲名が必要です' }, { status: 400 });
  }

  // 余計な文字をカット
  const cleanTitle = title.split(/ - | \(| \[/)[0].trim();

  try {
    // 🌟 新エンジン：LRCLIB APIに直接アクセス（スクレイピング不要！）
    const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(cleanTitle)}`;
    
    // LRCLIBに「自分のアプリからのアクセスだよ」と身分証を見せる（ブロック防止）
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SpotifyEnglishLearner/1.0.0' }
    });

    // Geniusで原文を確認するための検索リンクを生成（ボタン用）
    const geniusSearchUrl = `https://genius.com/search?q=${encodeURIComponent(artist + ' ' + cleanTitle)}`;

    if (!res.ok) {
      if (res.status === 404) {
        return NextResponse.json({ 
          lyrics: `「${cleanTitle}」の歌詞がデータベースに見つかりませんでした。\n（マイナーな楽曲や、インストゥルメンタル曲の可能性があります）`, 
          url: geniusSearchUrl 
        });
      }
      throw new Error('LRCLIB API Error');
    }

    const data = await res.json();

    if (!data.plainLyrics) {
      return NextResponse.json({ 
        lyrics: '歌詞が登録されていませんでした。', 
        url: geniusSearchUrl 
      });
    }

    // 完璧に綺麗なテキストデータ（plainLyrics）をそのまま返す
    return NextResponse.json({ lyrics: data.plainLyrics, url: geniusSearchUrl });

  } catch (error) {
    console.error("Lyrics Fetch Error:", error);
    return NextResponse.json({ error: '歌詞の取得中にエラーが発生しました', url: null }, { status: 500 });
  }
}

// Vercel強制デプロイ用のテスト書き込み