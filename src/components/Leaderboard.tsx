import { useState, useEffect } from 'react';
import { Trophy, ArrowLeft, Medal } from 'lucide-react';

interface User {
  id: string;
  username: string;
  words_read: number;
  level: number;
}

interface LeaderboardProps {
  onClose: () => void;
  currentUserId: string;
}

export default function Leaderboard({ onClose, currentUserId }: LeaderboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load leaderboard", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="absolute inset-0 z-50 bg-zinc-950 text-zinc-100 flex flex-col">
      <div className="p-4 flex items-center border-b border-zinc-800">
        <button 
          onClick={onClose}
          className="p-2 -ml-2 rounded-full hover:bg-zinc-800 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-bold ml-2 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-500" />
          Leaderboard
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-3">
            {users.map((user, index) => (
              <div 
                key={user.id} 
                className={`flex items-center p-4 rounded-2xl ${
                  user.id === currentUserId 
                    ? 'bg-emerald-900/30 border border-emerald-500/30' 
                    : 'bg-zinc-900 border border-zinc-800'
                }`}
              >
                <div className="w-8 font-bold text-zinc-500 flex justify-center">
                  {index === 0 ? <Medal className="w-6 h-6 text-yellow-500" /> : 
                   index === 1 ? <Medal className="w-6 h-6 text-zinc-400" /> : 
                   index === 2 ? <Medal className="w-6 h-6 text-amber-700" /> : 
                   index + 1}
                </div>
                
                <div className="ml-4 flex-1">
                  <div className="font-semibold text-lg flex items-center gap-2">
                    {user.username}
                    {user.id === currentUserId && (
                      <span className="text-[10px] uppercase tracking-wider bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">You</span>
                    )}
                  </div>
                  <div className="text-sm text-zinc-400">Level {user.level}</div>
                </div>
                
                <div className="text-right">
                  <div className="font-mono text-xl font-bold text-emerald-400">
                    {user.words_read.toLocaleString()}
                  </div>
                  <div className="text-xs text-zinc-500 uppercase tracking-wider">Words</div>
                </div>
              </div>
            ))}
            
            {users.length === 0 && (
              <div className="text-center text-zinc-500 mt-10">
                No readers yet. Be the first!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
