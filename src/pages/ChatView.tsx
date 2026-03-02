import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Send, Paperclip, ArrowLeft, Loader2, Image as ImageIcon, FileText, MessageSquare, X } from 'lucide-react';
import MathMarkdown from '../components/MathMarkdown';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChatView() {
  const { id } = useParams();
  const [chat, setChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/chats/${id}`)
      .then(res => res.json())
      .then(data => setChat(data));

    fetch(`/api/chats/${id}/messages`)
      .then(res => res.json())
      .then(data => setMessages(data));
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !file) return;

    const formData = new FormData();
    formData.append('content', input);
    if (file) {
      formData.append('file', file);
    }

    // Optimistic UI
    const tempMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      file_url: file ? URL.createObjectURL(file) : null,
      file_mime_type: file?.type
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setInput('');
    setFile(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/chats/${id}/messages`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send message');
      }
      
      // Replace temp message with actual and add model response
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempMessage.id),
        data.userMessage,
        data.modelMessage
      ].filter(Boolean));
    } catch (error) {
      console.error("Failed to send message", error);
      setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
      alert("Failed to send message. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!chat) return <div className="flex h-full items-center justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <header className="flex-none h-16 border-b border-zinc-800/50 flex items-center px-4 md:px-6 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-10">
        <Link to={`/stacks/${chat.stack_id}`} className="mr-4 p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-semibold text-zinc-100 tracking-tight">{chat.title}</h1>
          {chat.concepts && (
            <div className="text-xs text-zinc-500 truncate max-w-md">
              {JSON.parse(chat.concepts).slice(0, 3).join(' • ')}
            </div>
          )}
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400 mb-6">
              <MessageSquare size={32} />
            </div>
            <h2 className="text-xl font-semibold text-zinc-200 mb-2">Start learning</h2>
            <p className="text-zinc-400 mb-8">
              Ask a math question, upload a PDF of your notes, or share an image of a problem you're stuck on.
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id || i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-br-sm shadow-sm shadow-indigo-500/20' 
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm shadow-sm'
              }`}>
                {msg.file_url && (
                  <div className="mb-3">
                    {msg.file_mime_type?.startsWith('image/') ? (
                      <img src={msg.file_url} alt="Uploaded" className="max-w-full h-auto rounded-xl border border-zinc-700/50" />
                    ) : (
                      <div className="flex items-center gap-3 bg-zinc-950/50 p-3 rounded-xl border border-zinc-700/50">
                        <FileText size={20} className="text-indigo-300" />
                        <span className="text-sm font-medium truncate">Document attached</span>
                      </div>
                    )}
                  </div>
                )}
                {msg.content && (
                  msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap text-sm md:text-base leading-relaxed">{msg.content}</div>
                  ) : (
                    <MathMarkdown content={msg.content} />
                  )
                )}
              </div>
            </motion.div>
          ))
        )}
        
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-bl-sm p-4 flex items-center gap-3">
              <Loader2 size={18} className="animate-spin text-indigo-400" />
              <span className="text-sm text-zinc-400 font-medium">Thinking...</span>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex-none p-4 md:p-6 bg-zinc-950 border-t border-zinc-800/50">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto relative">
          <AnimatePresence>
            {file && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-full left-0 mb-3 bg-zinc-800 border border-zinc-700 rounded-xl p-2 pr-4 flex items-center gap-3 shadow-lg"
              >
                <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center text-zinc-400">
                  {file.type.startsWith('image/') ? <ImageIcon size={20} /> : <FileText size={20} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-200 truncate">{file.name}</p>
                  <p className="text-xs text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-700 rounded-md transition-colors"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex items-end gap-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-2 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all shadow-sm">
            <input
              type="file"
              ref={fileInputRef}
              onChange={e => setFile(e.target.files?.[0] || null)}
              className="hidden"
              accept="image/*,application/pdf"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-xl transition-colors shrink-0"
            >
              <Paperclip size={20} />
            </button>
            
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder="Ask a math question..."
              className="flex-1 max-h-32 min-h-[44px] bg-transparent border-none resize-none py-3 px-2 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-0 text-sm md:text-base leading-relaxed"
              rows={1}
            />
            
            <button
              type="submit"
              disabled={(!input.trim() && !file) || isLoading}
              className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 shadow-sm shadow-indigo-500/20"
            >
              <Send size={20} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
