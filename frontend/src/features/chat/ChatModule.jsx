import { useState } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { ChatMessageList } from './ChatMessageList';

export default function ChatModule({ messages = [], onSendMessage, disabled = false, isThinking = false, suggestions = [] }) {
    const [input, setInput] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim() || disabled) return;
        onSendMessage(input);
        setInput('');
    };

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-5 py-3 border-b border-white/10">
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                    <Bot className="w-4 h-4 text-indigo-400" /> Diet Assistant
                </h3>
            </div>

            {/* Messages Area */}
            <div className="flex-1 min-h-0">
                <ChatMessageList smooth>
                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                        >
                            <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 ${msg.role === 'user' ? 'bg-indigo-500/30 text-indigo-200' : 'bg-emerald-500/20 text-emerald-200'}`}
                            >
                                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                            </div>
                            <div
                                className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap ${msg.role === 'user'
                                    ? 'bg-indigo-600 text-white rounded-tr-sm shadow-lg'
                                    : 'bg-white/10 border border-white/10 text-gray-100 rounded-tl-sm'
                                    }`}
                            >
                                {msg.content}
                            </div>
                        </div>
                    ))}
                    {isThinking && (
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 bg-emerald-500/20 text-emerald-200">
                                <Bot className="w-4 h-4" />
                            </div>
                            <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-white/10 border border-white/10 flex gap-1">
                                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" />
                                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce [animation-delay:150ms]" />
                                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce [animation-delay:300ms]" />
                            </div>
                        </div>
                    )}
                </ChatMessageList>
            </div>

            {/* Suggested questions */}
            {suggestions.length > 0 && !isThinking && (
                <div className="px-3 pt-2 flex gap-2 overflow-x-auto no-scrollbar">
                    {suggestions.map((q) => (
                        <button
                            key={q}
                            type="button"
                            onClick={() => onSendMessage(q)}
                            disabled={disabled}
                            className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-gray-100 hover:bg-indigo-600 hover:border-indigo-500 transition-colors disabled:opacity-50"
                        >
                            {q}
                        </button>
                    ))}
                </div>
            )}

            {/* Input Area */}
            <form onSubmit={handleSubmit} className="p-3 border-t border-white/10">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about your food..."
                        disabled={disabled}
                        className="flex-1 px-4 py-2 bg-white/10 border border-white/10 text-white placeholder-gray-400 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || disabled}
                        className="p-2 px-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        aria-label="Send"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
