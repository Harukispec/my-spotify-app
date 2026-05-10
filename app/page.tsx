"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

export default function Home() {
  const { data: session, status } = useSession() as any;
  const [trackInfo, setTrackInfo] = useState<any>(null);
  const [lyrics, setLyrics] = useState<string>("");
  const [geniusUrl, setGeniusUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // 1. 歌詞検索ロジック (自動英語名対応版)
  const fetchLyrics = async (spotifyArtistData: any, title: string) => {
    const manualToken = "eZzkNT6GloftMmVYtlZxn79FlcM4IICPflAOebEWsQWLOME-3Ex873Zua8vAeKXE"; 
    const envToken = process.env.NEXT_PUBLIC_GENIUS_ACCESS_TOKEN;
    const token = manualToken || envToken;

    if (!token) return;

    try {
      // 1. アーティスト名のクリーンアップ（カタカナを英語に）
      const artistMap: { [key: string]: string } = {
        "ファレル・ウィリアムス": "Pharrell Williams",
        "ダニエル・パウター": "Daniel Powter",
        "クリーン・バンディット": "Clean Bandit",
        "ワン・ダイレクション": "One Direction",
      };
      const artistName = artistMap[spotifyArtistData.name] || spotifyArtistData.name;

      // 2. 曲名のクリーンアップ
      // 「- From "Despicable Me 2"」や「- Remastered」などの余計な後ろの部分をカットします
      const cleanTitle = title.split(" - ")[0].split(" (")[0];

      // 3. 検索クエリを作成
      const query = encodeURIComponent(`${artistName} ${cleanTitle}`);
      console.log("Searching for:", `${artistName} ${cleanTitle}`); // デバッグ用

      const res = await fetch(`https://api.genius.com/search?q=${query}&access_token=${token}`);
      const data = await res.json();

      if (data.response.hits.length > 0) {
        const match = data.response.hits[0].result;
        setGeniusUrl(match.url);
        setLyrics(`Geniusで特定しました：${match.full_title}`);
      } else {
        setGeniusUrl("");
        setLyrics(`「${artistName} ${cleanTitle}」で見つかりませんでした。`);
      }
    } catch (e) {
      console.error("Genius Error:", e);
    }
  };

  // 2. Spotify再生状況取得ロジック (useCallbackで共通化)
  const getCurrentlyPlaying = useCallback(async () => {
  if (!session?.accessToken) return;
  
  if (typeof window !== "undefined") {
      (window as any).myToken = session.accessToken;
    }
    
  try {
    const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: "no-store",
    });

    console.log("ステータスコード:", response.status);

    if (response.status === 200) {
      // ここで1回だけ解析し、変数 data に入れる
      const data = await response.json();
      console.log("レスポンス内容:", data);
      
      // 曲が変わった時だけ処理をする
      if (data.item?.id !== trackInfo?.item?.id) {
        setTrackInfo(data);
        setGeniusUrl(""); // 一旦クリア
        fetchLyrics(data.item.artists[0].name, data.item.name);
      }
    } else if (response.status === 204) {
      console.log("再生中の曲がありません（204 No Content）");
      setTrackInfo(null);
      setLyrics("Spotifyで曲を再生してください");
    } else {
      // 403などのエラー時もログが見れるようにする
      const errorData = await response.text(); 
      console.log("エラー内容:", errorData);
    }
  } catch (e) {
    console.error("Spotify Error:", e);
  }
}, [session, trackInfo, fetchLyrics]);
  // 3. 自動更新（ポーリング）の設定
  useEffect(() => {
    if (!isClient || status !== "authenticated") return;

    // 初回実行
    getCurrentlyPlaying();

    // 30秒ごとに実行
    const interval = setInterval(() => {
      getCurrentlyPlaying();
    }, 30000); 

    return () => clearInterval(interval); // クリーンアップ
  }, [isClient, status, getCurrentlyPlaying]);

  if (!isClient || status === "loading") {
    return <p style={{ textAlign: "center", marginTop: "50px" }}>Loading...</p>;
  }

  return (
    <main style={{ padding: "40px", textAlign: "center", fontFamily: "sans-serif", backgroundColor: "#f0f2f5", minHeight: "100vh" }}>
      <header style={{ marginBottom: "30px" }}>
        <h1 style={{ color: "#1DB954", margin: 0 }}>🎧 Spotify English Learner</h1>
        <p style={{ fontSize: "12px", color: "#888" }}>30秒ごとに自動更新中</p>
      </header>

      {session ? (
        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          {/* 曲情報カード */}
          <div style={{ background: "white", padding: "20px", borderRadius: "20px", boxShadow: "0 4px 15px rgba(0,0,0,0.1)", marginBottom: "20px" }}>
            {trackInfo && trackInfo.item ? (
              <div style={{ display: "flex", alignItems: "center", gap: "25px", textAlign: "left" }}>
                <img 
                  src={trackInfo.item.album.images[0].url} 
                  style={{ width: "100px", borderRadius: "10px", boxShadow: "0 4px 10px rgba(0,0,0,0.2)" }} 
                  alt="Album Art" 
                />
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: "bold", fontSize: "20px", margin: "0 0 5px 0" }}>{trackInfo.item.name}</p>
                  <p style={{ color: "#1DB954", fontWeight: "bold", margin: "0 0 15px 0" }}>{trackInfo.item.artists[0].name}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "12px", color: "#999" }}>再生中</span>
                    <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#1DB954", animation: "pulse 1.5s infinite" }}></div>
                  </div>
                </div>
                <button 
                  onClick={() => { setLoading(true); getCurrentlyPlaying().finally(() => setLoading(false)); }} 
                  style={{ background: "#eee", border: "none", padding: "10px", borderRadius: "50%", cursor: "pointer" }}
                  title="強制更新"
                >
                  🔄
                </button>
              </div>
            ) : (
              <div style={{ padding: "20px" }}>
                <p>再生中の曲がありません。Spotifyで音楽を流してください。</p>
              </div>
            )}
          </div>

          {/* 歌詞エリア */}
          <div style={{ background: "white", padding: "30px", borderRadius: "20px", textAlign: "center", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }}>
            <h3 style={{ borderBottom: "2px solid #1DB954", paddingBottom: "10px", marginTop: "0", textAlign: "left" }}>Lyrics</h3>
            
            {geniusUrl ? (
              <div style={{ padding: "30px 20px" }}>
                <div style={{ fontSize: "40px", marginBottom: "15px" }}>📖</div>
                <h4 style={{ margin: "0 0 20px 0" }}>歌詞の準備ができました</h4>
                
                <a 
                  href={geniusUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-block",
                    background: "#ffff64", 
                    color: "black",
                    padding: "15px 35px",
                    borderRadius: "50px",
                    fontWeight: "bold",
                    textDecoration: "none",
                    fontSize: "16px",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
                  }}
                >
                  🐝 Geniusで歌詞を読み込む
                </a>
              </div>
            ) : (
              <div style={{ padding: "40px", color: "#999" }}>
                <p>{lyrics || "再生中の曲を解析しています..."}</p>
              </div>
            )}
          </div>

          <Link href="/api/auth/signout" style={{ display: "block", marginTop: "30px", color: "#999", textDecoration: "none", fontSize: "12px" }}>
            ログアウト
          </Link>
        </div>
      ) : (
        <Link href="/api/auth/signin" style={{ background: "#1DB954", color: "white", padding: "15px 40px", borderRadius: "30px", textDecoration: "none", fontWeight: "bold" }}>
          Spotifyと連携する
        </Link>
      )}

      <style jsx>{`
        @keyframes pulse {
          0% { transform: scale(0.95); opacity: 0.5; }
          50% { transform: scale(1.05); opacity: 1; }
          100% { transform: scale(0.95); opacity: 0.5; }
        }
      `}</style>
    </main>
  );
}