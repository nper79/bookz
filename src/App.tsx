import React, { useState, useEffect } from 'react';
import { BookChunk, parseEpub } from './lib/epubParser';
import Reader from './components/Reader';
import Leaderboard from './components/Leaderboard';
import Login from './components/Login';
import { Upload, BookOpen } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [chunks, setChunks] = useState<BookChunk[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    const id = localStorage.getItem('reader_user_id');
    if (id) {
      fetch(`/api/users/${id}`)
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Not found');
        })
        .then(data => setUser(data))
        .catch(() => {
          localStorage.removeItem('reader_user_id');
        });
    }
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const parsedChunks = await parseEpub(file);
      setChunks(parsedChunks);
    } catch (err) {
      console.error("Failed to parse EPUB", err);
      alert("Failed to parse EPUB file. Please try another one.");
    } finally {
      setLoading(false);
    }
  };

  const handleProgress = async (words: number) => {
    if (!user) return;
    
    try {
      const res = await fetch(`/api/users/${user.id}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words })
      });
      const data = await res.json();
      setUser({ ...user, words_read: data.words_read, level: data.level });
    } catch (err) {
      console.error("Failed to update progress", err);
    }
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="h-screen w-full bg-zinc-950 text-zinc-100 font-sans overflow-hidden">
      {chunks.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full text-center space-y-8">
            <div className="mx-auto w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center mb-8 border border-zinc-800">
              <BookOpen className="w-10 h-10 text-emerald-500" />
            </div>
            
            <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user.username}</h1>
            
            <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 flex justify-between items-center text-left">
              <div>
                <div className="text-zinc-400 text-sm uppercase tracking-wider font-semibold mb-1">Level {user.level}</div>
                <div className="text-2xl font-mono font-bold text-emerald-400">{user.words_read.toLocaleString()} <span className="text-sm text-zinc-500 font-sans font-normal">words read</span></div>
              </div>
              <button 
                onClick={() => setShowLeaderboard(true)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition-colors"
              >
                Leaderboard
              </button>
            </div>

            <div className="pt-8">
              <label className="w-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-zinc-800 rounded-3xl hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all cursor-pointer group">
                <Upload className="w-10 h-10 text-zinc-500 group-hover:text-emerald-500 mb-4 transition-colors" />
                <span className="text-lg font-medium text-zinc-300 group-hover:text-emerald-400 transition-colors">
                  {loading ? 'Parsing Book...' : 'Upload EPUB Book'}
                </span>
                <span className="text-sm text-zinc-500 mt-2">
                  Tap to browse files
                </span>
                <input 
                  type="file" 
                  accept=".epub" 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  disabled={loading}
                />
              </label>
            </div>
          </div>
        </div>
      ) : (
        <Reader 
          chunks={chunks} 
          user={user} 
          onProgress={handleProgress} 
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {showLeaderboard && (
        <Leaderboard 
          currentUserId={user.id} 
          onClose={() => setShowLeaderboard(false)} 
        />
      )}
    </div>
  );
}
