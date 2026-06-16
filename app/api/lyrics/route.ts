import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const artist = searchParams.get('artist') || '';
  const title = searchParams.get('title') || '';

  if (!artist || !title) {
    return NextResponse.json({ error: 'アーティスト名と曲名が必要です' }, { status: 400 });
  }

  const cleanTitle = title.split(/ - | \(| \[/)[0].trim();
  const GeniusToken = "eZzkNT6GloftMmVYtlZxn79FlcM4IICPflAOebEWsQWLOME-3Ex873Zua8vAeKXE"; 

  try {
    let query = encodeURIComponent(`${artist} ${cleanTitle}`);
    let searchRes = await fetch(`https://api.genius.com/search?q=${query}&access_token=${GeniusToken}`);
    let searchData = await searchRes.json();

    if (!searchData.response.hits || searchData.response.hits.length === 0) {
      query = encodeURIComponent(cleanTitle);
      searchRes = await fetch(`https://api.genius.com/search?q=${query}&access_token=${GeniusToken}`);
      searchData = await searchRes.json();
    }

    if (!searchData.response.hits || searchData.response.hits.length === 0) {
      return NextResponse.json({ lyrics: `「${cleanTitle}」がGeniusで見つかりませんでした。`, url: null });
    }

    let targetHit = searchData.response.hits.find((hit: any) => {
      if (hit.type !== 'song') return false;
      const hitTitle = hit.result.title.toLowerCase();
      const targetTitle = cleanTitle.toLowerCase();
      return hitTitle.includes(targetTitle) || targetTitle.includes(hitTitle);
    });

    if (!targetHit) {
      targetHit = searchData.response.hits.find((hit: any) => hit.type === 'song');
    }

    if (!targetHit) {
      return NextResponse.json({ lyrics: '該当する曲のデータがありません。', url: null });
    }

    const lyricsPageUrl = targetHit.result.url;

    // ==========================================
    // 🌟 最終奥義：ハイブリッド取得システム
    // ==========================================
    let html = "";
    
    // 1. まずは真正面からアクセスを試みる（ローカル環境用）
    const directRes = await fetch(lyricsPageUrl, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' 
      }
    });

    if (directRes.ok) {
      // 成功したらそのままHTMLを使う
      html = await directRes.text();
    } else if (directRes.status === 403) {
      // 2. ブロックされたら、身代わりサーバー（AllOrigins）を経由して迂回取得する
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(lyricsPageUrl)}`;
      const proxyRes = await fetch(proxyUrl);
      
      if (!proxyRes.ok) {
        return NextResponse.json({ 
          lyrics: 'プロキシを経由してもGeniusのセキュリティを突破できませんでした。', 
          url: lyricsPageUrl 
        });
      }
      
      const proxyData = await proxyRes.json();
      html = proxyData.contents; // 身代わりが取得したHTMLの中身を引き継ぐ
    } else {
      return NextResponse.json({ 
        lyrics: `不明なエラーが発生しました (Status: ${directRes.status})`, 
        url: lyricsPageUrl 
      });
    }

    // ==========================================
    // ✂️ 以降は今までと同じ（切り取り作業）
    // ==========================================
    const $ = cheerio.load(html);
    let lyricsText = '';
    
    const containers = $('[data-lyrics-container="true"], div[class^="Lyrics__Container"], #lyrics-root');
    
    if (containers.length > 0) {
      containers.each((i, el) => {
        $(el).find('br').replaceWith('\n');
        $(el).find('div').prepend('\n'); 
        lyricsText += $(el).text() + '\n\n'; 
      });
    } else {
      lyricsText = $('.lyrics').text().trim();
    }

    lyricsText = lyricsText.replace(/\n{3,}/g, '\n\n').trim();

    const firstBracketIndex = lyricsText.indexOf('[');
    if (firstBracketIndex !== -1 && firstBracketIndex < 1000) {
      lyricsText = lyricsText.substring(firstBracketIndex);
    }

    lyricsText = lyricsText.replace(/\d*Embed[\s\S]*$/i, '').trim();

    if (!lyricsText) {
      return NextResponse.json({ lyrics: '歌詞ページの解析に失敗しました。', url: lyricsPageUrl });
    }

    return NextResponse.json({ lyrics: lyricsText, url: lyricsPageUrl });

  } catch (error) {
    console.error("Genius Scraping Error:", error);
    return NextResponse.json({ error: '歌詞の取得中にエラーが発生しました', url: null }, { status: 500 });
  }
}