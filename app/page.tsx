"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";

export default function Home() {
  const { data: session, status } = useSession() as any;
  const [trackInfo, setTrackInfo] = useState<any>(null);
  const [lyrics, setLyrics] = useState<string>("");
  const [geniusUrl, setGeniusUrl] = useState<string>("");
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // 🌟新機能のための状態（State）
  const [selectedText, setSelectedText] = useState<string>("");
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 });
  const lyricsAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // 画面のどこかをクリックしたら、翻訳ポップアップを消す
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.toString().trim() === "") {
        setSelectedText("");
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  const fetchLyrics = async (artistName: string, title: string) => {
    setIsLoadingLyrics(true);
    setLyrics("歌詞を検索中...");
    setGeniusUrl("");

    try {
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
          "Accept-Language": "en-US,en;q=0.9"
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

  // 🌟新機能：テキストを選択（ハイライト）した時の処理
  const handleTextSelect = () => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();

    if (text && text.length > 0) {
      // 選択したテキストの画面上の位置を計算
      const range = selection?.getRangeAt(0);
      const rect = range?.getBoundingClientRect();
      
      if (rect && lyricsAreaRef.current) {
        // 親要素（lyricsArea）を基準にした相対位置を計算
        const parentRect = lyricsAreaRef.current.getBoundingClientRect();
        setPopupPos({
          x: rect.left - parentRect.left + (rect.width / 2),
          y: rect.top - parentRect.top - 45, // 選択範囲の少し上に表示
        });
        setSelectedText(text);
      }
    } else {
      setSelectedText("");
    }
  };

  const renderInteractiveLyrics = (rawLyrics: string) => {
    if (!rawLyrics) return null;
    const lines = rawLyrics.split("\n");

    return lines.map((line, lineIdx) => {
      if (line.startsWith("[") && line.endsWith("]")) {
        return (
          <p key={lineIdx} style={{ color: "#1DB954", fontWeight: "bold", margin: "15px 0 5px 0" }}>
            {line}
          </p>
        );
      }

      const words = line.split(" ");
      return (
        <p key={lineIdx} style={{ margin: "4px 0", lineHeight: "1.8" }}>
          {words.map((word, wordIdx) => {
            const cleanWord = word.replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?"’]+|[.,\/#!$%\^&\*;:{}=\-_`~()?"’]+$/g, "");
            if (!cleanWord) return <span key={wordIdx}>{word} </span>;
            
            const weblioUrl = `https://ejje.weblio.jp/content/${encodeURIComponent(cleanWord)}`;

            return (
              <span key={wordIdx} style={{ display: "inline-block" }}>
                <a
                  href={weblioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#333",
                    textDecoration: "none",
                    padding: "2px 4px",
                    borderRadius: "4px",
                    transition: "all 0.2s",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#1DB954";
                    e.currentTarget.style.color = "white";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.color = "#333";
                  }}
                  title={`Weblioで「${cleanWord}」を調べる`}
                >
                  {word}
                </a>
                <span> </span>
              </span>
            );
          })}
        </p>
      );
    });
  };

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
            boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
            position: "relative" // ポップアップの基準位置にするために必要
          }}
          ref={lyricsAreaRef} // 🌟 ここを基準点に設定
          >
            <h3 style={{ 
              borderBottom: "2px solid #1DB954", 
              paddingBottom: "10px", 
              marginTop: "0", 
              textAlign: "left"
            }}>
              Lyrics (単語はクリック、文章は選択で翻訳)
            </h3>
            
            {/* 🌟ポップアップボタン：テキストが選択されている時だけ表示される */}
            {selectedText && (
              <a
                href={`https://www.deepl.com/ja/translator#en/ja/${encodeURIComponent(selectedText)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  position: "absolute",
                  left: `${popupPos.x}px`,
                  top: `${popupPos.y}px`,
                  transform: "translateX(-50%)", // ちょうど真ん中に配置
                  backgroundColor: "#0f2b46", // DeepLのブランドカラー
                  color: "white",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: "bold",
                  textDecoration: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                  zIndex: 100,
                  pointerEvents: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  whiteSpace: "nowrap"
                }}
              >
                🌊 DeepLで翻訳
              </a>
            )}

            <div 
              style={{ 
                padding: "20px", 
                color: "#333",
                maxHeight: "450px", 
                overflowY: "auto",
                marginBottom: "20px",
                textAlign: "left"
              }}
              // 🌟 スマホ（タッチ）とPC（マウス）の選択終了を検知
              onMouseUp={handleTextSelect}
              onTouchEnd={handleTextSelect}
            >
              {isLoadingLyrics ? (
                <p style={{ color: "#1DB954", animation: "pulse 1.5s infinite", textAlign: "center" }}>歌詞を検索中...</p>
              ) : lyrics.includes("見つかりませんでした") || lyrics.includes("再生してください") ? (
                <p style={{ textAlign: "center", color: "#999" }}>{lyrics}</p>
              ) : (
                <div>{renderInteractiveLyrics(lyrics)}</div>
              )}
            </div>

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