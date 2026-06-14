"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

export default function Home() {
  const { data: session, status } = useSession() as any;
  const [trackInfo, setTrackInfo] = useState<any>(null);
  const [lyrics, setLyrics] = useState<string>("");
  const [geniusUrl, setGeniusUrl] = useState<string>(""); // 🌟追加：URLを保存する箱
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const fetchLyrics = async (artistName: string, title: string) => {
    setIsLoadingLyrics(true);
    setLyrics("歌詞を検索中...");
    setGeniusUrl("");

    try {
      // 辞書（artistMap）は削除し、そのままの英語名を使います
      const cleanTitle = title.split(" - ")[0].split(" (")[0];

      const res = await fetch(
        `/api/lyrics?title=${encodeURIComponent(cleanTitle)}&artist=${encodeURIComponent(artistName)}`
      );
      const data = await res.json();

      if (res.ok && data.lyrics) {
        setLyrics(data.lyrics);
        setGeniusUrl(data.url || "");
      } else {
        setLyrics(`「${artistName} - ${cleanTitle}」の歌詞が見つかりませんでした。`);
        setGeniusUrl(data.url || "");
      }
    } catch (e) {
      console.error("Lyrics Error:", e);
      setLyrics("歌詞の取得中にエラーが発生しました。");
    } finally {
      setIsLoadingLyrics(false);
    }
  };

  const getCurrentlyPlaying = useCallback(async () => {
    if (!session?.accessToken) return;

    if (typeof window !== "undefined") {
      (window as any).myToken = session.accessToken;
    }

    try {
      const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { 
        Authorization: `Bearer ${session.accessToken}`,
        "Accept-Language": "en-US,en;q=0.9"  // 👈 追加：Spotifyに「英語で返して！」と命令する
      },
      cache: "no-store",
    });

      if (response.status === 200) {
        const data = await response.json();
        if (data.item?.id !== trackInfo?.item?.id) {
          setTrackInfo(data);
          fetchLyrics(data.item.artists[0].name, data.item.name);
        }
      } else if (response.status === 204) {
        setTrackInfo(null);
        setLyrics("Spotifyで曲を再生してください");
        setGeniusUrl("");
      }
    } catch (e) {
      console.error("Spotify Error:", e);
    }
  }, [session, trackInfo, fetchLyrics]);

  useEffect(() => {
    if (!isClient || status !== "authenticated") return;
    getCurrentlyPlaying();
    const interval = setInterval(() => getCurrentlyPlaying(), 30000);
    return () => clearInterval(interval);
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

          <div style={{ 
            background: "white", 
            padding: "30px", 
            borderRadius: "20px", 
            textAlign: "center", 
            boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
          }}>
            <h3 style={{ 
              borderBottom: "2px solid #1DB954", 
              paddingBottom: "10px", 
              marginTop: "0", 
              textAlign: "left"
            }}>
              Lyrics
            </h3>
            
            <div style={{ 
              padding: "20px", 
              color: "#333",
              maxHeight: "450px", 
              overflowY: "auto",
              marginBottom: "20px"
            }}>
              {isLoadingLyrics ? (
                <p style={{ color: "#1DB954", animation: "pulse 1.5s infinite" }}>歌詞を検索中...</p>
              ) : (
                <p style={{ 
                  whiteSpace: "pre-line", 
                  lineHeight: "2.0",
                  fontSize: "16px" 
                }}>
                  {lyrics || "再生中の曲を解析しています..."}
                </p>
              )}
            </div>

            {/* 🌟追加：Geniusへのリンクボタン（URLがある時だけ表示） */}
            {geniusUrl && (
              <div style={{ borderTop: "1px solid #eee", paddingTop: "20px" }}>
                <a 
                  href={geniusUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-block",
                    background: "#ffff64", 
                    color: "black",
                    padding: "10px 25px",
                    borderRadius: "50px",
                    fontWeight: "bold",
                    textDecoration: "none",
                    fontSize: "14px",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
                  }}
                >
                  🐝 Geniusで原文を確認する
                </a>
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