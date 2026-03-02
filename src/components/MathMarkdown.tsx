import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import ErrorBoundary from './ErrorBoundary';

interface MathMarkdownProps {
  content: string;
}

export default function MathMarkdown({ content }: MathMarkdownProps) {
  return (
    <ErrorBoundary>
      <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0">
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            code({ node, className, children, ...props }: any) {
              const match = /language-(\w+)/.exec(className || '');
              return match ? (
                <div className="bg-zinc-900 rounded-md overflow-hidden my-4">
                  <div className="bg-zinc-800 px-4 py-2 text-xs text-zinc-400 font-mono flex justify-between items-center">
                    <span>{match[1]}</span>
                  </div>
                  <div className="p-4 overflow-x-auto">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </div>
                </div>
              ) : (
                <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-sm font-mono text-zinc-200" {...props}>
                  {children}
                </code>
              );
            },
            p({ children }) {
              return <p className="mb-4 last:mb-0">{children}</p>;
            },
            a({ href, children }) {
              return <a href={href} className="text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>;
            }
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </ErrorBoundary>
  );
}
