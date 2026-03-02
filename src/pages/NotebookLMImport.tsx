import React, { useState, useEffect } from 'react';
import { BookOpen, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function NotebookLMImport() {
  const [text, setText] = useState('');
  const [stacks, setStacks] = useState<any[]>([]);
  const [selectedStack, setSelectedStack] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/stacks')
      .then(res => res.json())
      .then(data => {
        setStacks(data);
        if (data.length > 0) setSelectedStack(data[0].id);
      });
  }, []);

  const handleImport = async () => {
    if (!text.trim() || !selectedStack) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/tools/process-notebooklm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, stack_id: selectedStack })
      });
      const chat = await res.json();
      navigate(`/chats/${chat.id}`);
    } catch (error) {
      console.error("Failed to import", error);
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 md:p-10">
      <div className="mb-10 text-center">
        <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400 mx-auto mb-6">
          <BookOpen size={32} />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100 mb-3">
          Import from NotebookLM
        </h1>
        <p className="text-zinc-400 text-lg max-w-xl mx-auto leading-relaxed">
          Paste your conversation history from NotebookLM or other AI tools. We'll summarize it, extract concepts, and map it into your stack.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-xl"
      >
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">Select Target Stack</label>
            {stacks.length === 0 ? (
              <div className="text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3">
                <span className="font-semibold">No stacks available.</span> Please create a stack first from the Home page.
              </div>
            ) : (
              <select
                value={selectedStack}
                onChange={e => setSelectedStack(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all appearance-none shadow-inner"
              >
                {stacks.map(stack => (
                  <option key={stack.id} value={stack.id}>{stack.name}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">Conversation Text</label>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Paste your conversation here..."
              className="w-full h-64 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none shadow-inner"
            />
          </div>

          <button
            onClick={handleImport}
            disabled={!text.trim() || !selectedStack || isLoading}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-indigo-500/20"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
            {isLoading ? 'Processing & Mapping...' : 'Import Conversation'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
