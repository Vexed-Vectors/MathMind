import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Plus, MessageSquare, ArrowLeft, Network, GitMerge, GitBranch, Link as LinkIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export default function StackView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [stack, setStack] = useState<any>(null);
  const [chats, setChats] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');
  const [isCreating, setIsCreating] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState('');

  useEffect(() => {
    fetch('/api/stacks')
      .then(res => res.json())
      .then(data => {
        const current = data.find((s: any) => s.id === id);
        if (current) setStack(current);
      });

    fetch(`/api/stacks/${id}/chats`)
      .then(res => res.json())
      .then(data => setChats(data));

    fetch(`/api/stacks/${id}/connections`)
      .then(res => res.json())
      .then(data => setConnections(data));
  }, [id]);

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatTitle.trim()) return;

    const res = await fetch('/api/chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stack_id: id, title: newChatTitle })
    });
    const chat = await res.json();
    navigate(`/chats/${chat.id}`);
  };

  if (!stack) return <div className="p-10 text-zinc-400">Loading stack...</div>;

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-10">
      <div className="mb-8">
        <Link to="/" className="inline-flex items-center text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors mb-6">
          <ArrowLeft size={16} className="mr-2" />
          Back to Stacks
        </Link>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-zinc-100 mb-3">{stack.name}</h1>
            <p className="text-zinc-400 text-lg max-w-2xl leading-relaxed">{stack.description}</p>
          </div>
          
          <div className="flex items-center gap-3 bg-zinc-900/50 p-1.5 rounded-xl border border-zinc-800">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                viewMode === 'list' 
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm' 
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
              }`}
            >
              <MessageSquare size={16} />
              Chats
            </button>
            <button
              onClick={() => setViewMode('graph')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                viewMode === 'graph' 
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm' 
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
              }`}
            >
              <Network size={16} />
              Concept Map
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-zinc-200">Conversations</h2>
            <button
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-indigo-500/20"
            >
              <Plus size={16} />
              New Chat
            </button>
          </div>

          {isCreating && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg"
            >
              <form onSubmit={handleCreateChat} className="flex gap-3">
                <input
                  type="text"
                  value={newChatTitle}
                  onChange={e => setNewChatTitle(e.target.value)}
                  placeholder="What do you want to learn about? (e.g., Eigenvectors)"
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newChatTitle.trim()}
                  className="px-5 py-2 rounded-xl text-sm font-medium bg-zinc-100 text-zinc-900 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Start
                </button>
              </form>
            </motion.div>
          )}

          {chats.length === 0 && !isCreating ? (
            <div className="text-center py-20 border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/30">
              <MessageSquare size={32} className="mx-auto text-zinc-600 mb-4" />
              <h3 className="text-lg font-medium text-zinc-300 mb-2">No chats yet</h3>
              <p className="text-zinc-500 mb-6 max-w-sm mx-auto">Start a conversation to learn new concepts or upload materials to analyze.</p>
              <button
                onClick={() => setIsCreating(true)}
                className="inline-flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-5 py-2.5 rounded-xl font-medium transition-colors"
              >
                <Plus size={18} />
                Start a Chat
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chats.map((chat, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={chat.id}
                >
                  <Link
                    to={`/chats/${chat.id}`}
                    className="block bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-5 transition-all hover:bg-zinc-800/50 group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-medium text-zinc-100 group-hover:text-indigo-300 transition-colors line-clamp-1">
                        {chat.title}
                      </h3>
                      <span className="text-xs font-medium text-zinc-500 bg-zinc-950 px-2.5 py-1 rounded-full border border-zinc-800">
                        {new Date(chat.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    
                    <p className="text-sm text-zinc-400 line-clamp-2 mb-4 leading-relaxed">
                      {chat.summary || 'No summary available yet. Start chatting to generate concepts.'}
                    </p>
                    
                    {chat.concepts && (
                      <div className="flex flex-wrap gap-2 mt-auto">
                        {JSON.parse(chat.concepts).slice(0, 3).map((concept: string, idx: number) => (
                          <span key={idx} className="text-xs font-medium text-indigo-300/80 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                            {concept}
                          </span>
                        ))}
                        {JSON.parse(chat.concepts).length > 3 && (
                          <span className="text-xs font-medium text-zinc-500 bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800">
                            +{JSON.parse(chat.concepts).length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 min-h-[500px] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mr-20 -mt-20" />
          
          <h2 className="text-xl font-semibold text-zinc-200 mb-6 flex items-center gap-3">
            <Network className="text-indigo-400" />
            Concept Map
          </h2>
          
          {connections.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <GitBranch size={48} className="text-zinc-700 mb-4" />
              <p className="text-zinc-400 max-w-md">
                No connections found yet. The AI automatically analyzes your chats to find relationships between mathematical concepts. Keep chatting to build your map!
              </p>
            </div>
          ) : (
            <div className="space-y-4 relative z-10">
              {connections.map((conn) => {
                const source = chats.find(c => c.id === conn.source_chat_id);
                const target = chats.find(c => c.id === conn.target_chat_id);
                
                if (!source || !target) return null;
                
                let Icon = LinkIcon;
                let colorClass = "text-zinc-400 bg-zinc-800/50 border-zinc-700";
                
                if (conn.relationship_type === 'SAME_TOPIC') {
                  Icon = GitMerge;
                  colorClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                } else if (conn.relationship_type === 'ONE_FOLLOWS_FROM_OTHER') {
                  Icon = GitBranch;
                  colorClass = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
                }
                
                return (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={conn.id} 
                    className="flex flex-col md:flex-row md:items-center gap-4 p-5 bg-zinc-950 border border-zinc-800 rounded-2xl hover:border-zinc-700 transition-colors"
                  >
                    <Link to={`/chats/${source.id}`} className="flex-1 font-medium text-zinc-200 hover:text-indigo-300 transition-colors truncate">
                      {source.title}
                    </Link>
                    
                    <div className="flex flex-col items-center justify-center px-4 py-2 shrink-0">
                      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold tracking-wide ${colorClass}`}>
                        <Icon size={14} />
                        {conn.relationship_type.replace(/_/g, ' ')}
                      </div>
                      <span className="text-xs text-zinc-500 mt-2 text-center max-w-[200px] leading-tight">
                        {conn.description}
                      </span>
                    </div>
                    
                    <Link to={`/chats/${target.id}`} className="flex-1 font-medium text-zinc-200 hover:text-indigo-300 transition-colors truncate md:text-right">
                      {target.title}
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
