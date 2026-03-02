import React, { useState } from 'react';
import { FunctionSquare, ArrowRight, Copy, CheckCircle2, Loader2 } from 'lucide-react';
import MathMarkdown from '../components/MathMarkdown';
import { motion } from 'framer-motion';

export default function TextToLatex() {
  const [input, setInput] = useState('');
  const [latex, setLatex] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleConvert = async () => {
    if (!input.trim()) return;
    setIsLoading(true);
    setLatex('');
    try {
      const res = await fetch('/api/tools/text-to-latex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: input })
      });
      const data = await res.json();
      setLatex(data.latex);
    } catch (error) {
      console.error("Failed to convert", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(latex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 md:p-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100 mb-3 flex items-center gap-3">
          <FunctionSquare className="text-indigo-400" size={32} />
          Natural Language to LaTeX
        </h1>
        <p className="text-zinc-400 text-lg max-w-2xl leading-relaxed">
          Describe a mathematical formula in plain English, and the AI will convert it to formatted LaTeX code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-lg"
        >
          <label className="block text-sm font-medium text-zinc-400 mb-3">Input Description</label>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="e.g., summation of Aij times alphai for i from 1 to m"
            className="w-full h-48 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none shadow-inner"
          />
          <button
            onClick={handleConvert}
            disabled={!input.trim() || isLoading}
            className="w-full mt-4 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-indigo-500/20"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
            Convert to LaTeX
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-lg flex flex-col"
        >
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-zinc-400">LaTeX Output</label>
            {latex && (
              <button
                onClick={handleCopy}
                className="text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-1.5 text-xs font-medium bg-zinc-800/50 px-2.5 py-1.5 rounded-lg border border-zinc-700/50"
              >
                {copied ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            )}
          </div>
          
          <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 overflow-y-auto font-mono text-sm text-indigo-300 shadow-inner relative">
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-500">
                <Loader2 size={24} className="animate-spin" />
              </div>
            ) : latex ? (
              latex
            ) : (
              <span className="text-zinc-600 italic">Output will appear here...</span>
            )}
          </div>

          {latex && (
            <div className="mt-6 pt-6 border-t border-zinc-800/50">
              <label className="block text-sm font-medium text-zinc-400 mb-3">Preview</label>
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 flex items-center justify-center overflow-x-auto shadow-inner min-h-[100px]">
                <MathMarkdown content={`$$${latex}$$`} />
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
