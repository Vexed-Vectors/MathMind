import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Plus, ChevronRight, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const [stacks, setStacks] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newStackName, setNewStackName] = useState('');
  const [newStackDesc, setNewStackDesc] = useState('');

  useEffect(() => {
    fetch('/api/stacks')
      .then(res => res.json())
      .then(data => setStacks(data));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStackName.trim()) return;

    const res = await fetch('/api/stacks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newStackName, description: newStackDesc })
    });
    const stack = await res.json();
    setStacks([stack, ...stacks]);
    setIsCreating(false);
    setNewStackName('');
    setNewStackDesc('');
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100 mb-2">My Stacks</h1>
          <p className="text-zinc-400">Organize your math concepts into logical stacks.</p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm shadow-indigo-500/20"
        >
          <Plus size={18} />
          New Stack
        </button>
      </div>

      {isCreating && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-8 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Create a New Stack</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1.5">Stack Name</label>
              <input
                type="text"
                value={newStackName}
                onChange={e => setNewStackName(e.target.value)}
                placeholder="e.g., Linear Algebra, Calculus I"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1.5">Description (Optional)</label>
              <input
                type="text"
                value={newStackDesc}
                onChange={e => setNewStackDesc(e.target.value)}
                placeholder="Brief description of the topics covered"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newStackName.trim()}
                className="px-5 py-2 rounded-xl text-sm font-medium bg-zinc-100 text-zinc-900 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                Create Stack
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {stacks.length === 0 && !isCreating ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/30">
          <div className="w-16 h-16 rounded-2xl bg-zinc-800/50 flex items-center justify-center text-zinc-500 mb-6">
            <Layers size={32} />
          </div>
          <h3 className="text-xl font-semibold text-zinc-200 mb-2">No stacks yet</h3>
          <p className="text-zinc-400 max-w-md mb-8">
            Create your first stack to start organizing your math learning journey. Group related chats and discover connections between concepts.
          </p>
          <button
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white text-zinc-900 px-6 py-3 rounded-xl font-medium transition-colors shadow-sm"
          >
            <Plus size={20} />
            Create First Stack
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stacks.map((stack, i) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={stack.id}
            >
              <Link
                to={`/stacks/${stack.id}`}
                className="group block h-full bg-zinc-900 border border-zinc-800 hover:border-indigo-500/50 rounded-2xl p-6 transition-all hover:shadow-lg hover:shadow-indigo-500/5 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-10 -mt-10 transition-opacity group-hover:opacity-100 opacity-0" />
                
                <div className="flex items-start justify-between mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                    <BookOpen size={24} />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-zinc-950 flex items-center justify-center text-zinc-500 group-hover:text-zinc-300 group-hover:bg-zinc-800 transition-colors">
                    <ChevronRight size={18} />
                  </div>
                </div>
                
                <div className="relative z-10">
                  <h3 className="text-lg font-semibold text-zinc-100 mb-2 group-hover:text-indigo-300 transition-colors line-clamp-1">
                    {stack.name}
                  </h3>
                  <p className="text-sm text-zinc-400 line-clamp-2 leading-relaxed">
                    {stack.description || 'No description provided.'}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
