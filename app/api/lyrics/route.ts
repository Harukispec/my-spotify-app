import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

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

    const pageRes = await fetch(lyricsPageUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const html = await pageRes.text();

    const $ = cheerio.load(html);
    let lyricsText = '';
    
    $('[data-lyrics-container="true"]').each((i, el) => {
      // 🌟お掃除1：HTMLタグの区切りを改行に変換して文字のくっつきを防ぐ
      $(el).find('br').replaceWith('\n');
      $(el).find('div').prepend('\n'); 
      lyricsText += $(el).text() + '\n\n'; 
    });

    // 連続する改行を綺麗に整える
    lyricsText = lyricsText.replace(/\n{3,}/g, '\n\n').trim();

    // 🌟お掃除2：最初の「[」を見つけ、それより前のヘッダーや解説文をすべて消し去る
    const firstBracketIndex = lyricsText.indexOf('[');
    if (firstBracketIndex !== -1 && firstBracketIndex < 1000) {
      lyricsText = lyricsText.substring(firstBracketIndex);
    }

    // 🌟お掃除3：末尾にくっつく「Embed」などの共有ボタンのテキストを削除
    lyricsText = lyricsText.replace(/\d*Embed[\s\S]*$/i, '').trim();

    if (!lyricsText) {
      return NextResponse.json({ lyrics: '歌詞の抽出に失敗しました。', url: lyricsPageUrl });
    }

    return NextResponse.json({ lyrics: lyricsText, url: lyricsPageUrl });

  } catch (error) {
    console.error("Genius Scraping Error:", error);
    return NextResponse.json({ error: '歌詞の取得に失敗しました', url: null }, { status: 500 });
  }
}