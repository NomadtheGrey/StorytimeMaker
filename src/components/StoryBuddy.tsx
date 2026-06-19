import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Bot, Sparkles, Smile, HelpCircle, Flame, ArrowDown } from 'lucide-react';
import { ChatMessage, BUDDY_ROLES, Book, BuddyRole } from '../types';

interface StoryBuddyProps {
  currentBook?: Book;
  currentPageIndex?: number;
}

export default function StoryBuddy({ currentBook, currentPageIndex = 0 }: StoryBuddyProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState('story_owl');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const selectedRole = BUDDY_ROLES.find((r) => r.id === selectedRoleId) || BUDDY_ROLES[0];

  const currentActivePage = currentBook?.pages[currentPageIndex];

  // Initialize companion greeting when role changes
  useEffect(() => {
    let greeting = '';
    if (selectedRole.id === 'story_owl') {
      greeting = `Hoo-hoo! Hello there, little reader! 🦉 I am Barnaby. I'm so excited to explore the wonderful book "${currentBook?.title || 'Story adventures'}" with you! What part of our tale would you like to talk about today?`;
    } else if (selectedRole.id === 'silly_jester') {
      greeting = `Boing! *gasp* Hiya! 🤪 I'm Giggles! Let's talk about "${currentBook?.title || 'the story'}"! You want to hear a super goofy joke or suggest a crazy magic twist? Ask away! *wiggles ears*`;
    } else {
      greeting = `[bleep] Processing... Systems online! 🤖 Sparky the Gadget Bot reporting for duty! I am analyzing "${currentBook?.title || 'the narrative coordinates'}". Ask me how my sensors read this story or let's engineer a cosmic gadget! [bloop]`;
    }

    setMessages([
      {
        id: 'welcome',
        sender: 'buddy',
        text: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [selectedRoleId, currentBook?.id]);

  // Scroll to bottom of message threads
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping) return;

    setErrorStatus(null);
    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      // Craft specialized instruction injecting storybook context
      let contextInstruction = selectedRole.systemInstruction;
      if (currentBook) {
        contextInstruction += `
\n[CRITICAL CURRENT CONTEXT]:
The child is currently reading a custom book titled "${currentBook.title}".
Character of the Book: ${currentBook.character}
Setting of the Book: ${currentBook.setting}
Genre of the Book: ${currentBook.genre}
The page that is currently shown (Page ${currentPageIndex + 1}) has this text: "${currentActivePage?.text || ''}".
Refer to this active context naturally to make it seem like you are looking at the page with them!`;
      }

      // We send the full conversation history to /api/chat
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: messages.slice(-10), // Pass the last 10 messages for conversation memory
          message: textToSend,
          systemInstruction: contextInstruction,
        }),
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.message || 'Error from chatbot model');
      }

      const buddyMsg: ChatMessage = {
        id: Math.random().toString(),
        sender: 'buddy',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, buddyMsg]);
    } catch (err: any) {
      console.error('Bot reply failure:', err);
      setErrorStatus("Oops, my magic signals got crossed! Try asking again.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickQuestion = (type: 'word' | 'next' | 'joke' | 'gadget') => {
    if (!currentBook) return;
    let query = '';
    if (type === 'word') {
      query = `Can you explain one of the interesting words on this page and make a fun sentence with it?`;
    } else if (type === 'next') {
      query = `What do you think ${currentBook.character} should do next to solve this adventure?`;
    } else if (type === 'joke') {
      query = `Tell me a short, funny kid's joke about ${currentBook.character}!`;
    } else {
      query = `Let's make up a magical gadget or magical power that could help on this page!`;
    }
    handleSendMessage(query);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      
      {/* MINIMIZED BUTTON */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-5 py-4 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border-2 border-indigo-400 group"
          id="chat-buddy-open-btn"
        >
          <div className="relative">
            <Bot className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-400 border border-white rounded-full" />
          </div>
          <span className="font-extrabold text-xs tracking-wider uppercase">
            Talk to Story Buddy! ✨
          </span>
        </button>
      )}

      {/* EXPANDED CLUBHOUSE PANEL */}
      {isOpen && (
        <div 
          className="w-[360px] sm:w-[400px] h-[550px] bg-[#1a1a2e]/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/25 flex flex-col overflow-hidden animate-slide-up text-white"
          id="chat-buddy-clubhouse"
        >
          {/* HEADER CHAT ROOM */}
          <div className="bg-white/10 backdrop-blur-md border-b border-white/10 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-3xl filter drop-shadow">{selectedRole.emoji}</span>
              <div>
                <h4 className="text-sm font-extrabold tracking-wide">{selectedRole.name}</h4>
                <p className="text-[10px] text-indigo-200 leading-none">Your Story Companion</p>
              </div>
            </div>
            
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ACTIVE ROLE CHOOSER */}
          <div className="bg-white/5 p-2.5 border-b border-white/10 flex gap-2 overflow-x-auto justify-center select-none">
            {BUDDY_ROLES.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className={`py-1 px-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-1 cursor-pointer truncate ${
                  selectedRoleId === role.id
                    ? 'bg-indigo-600 text-white border border-indigo-400 shadow-lg shadow-indigo-600/30'
                    : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10'
                }`}
                title={role.description}
              >
                <span>{role.emoji}</span>
                <span className="text-[10px]">{role.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* CHAT MESSAGE THREAD */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gradient-to-b from-[#1a1a2e]/80 via-[#272740]/40 to-[#1a1a2e]/80">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex max-w-[85%] flex-col ${
                  msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                <div
                  className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed font-medium shadow-md ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white border border-indigo-400 rounded-tr-none'
                      : 'bg-white/10 backdrop-blur-md border border-white/15 text-white rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[9px] text-white/40 mt-1 pl-1 pr-1 font-mono">{msg.timestamp}</span>
              </div>
            ))}

            {/* Typing Loader bubble */}
            {isTyping && (
              <div className="flex items-center gap-1.5 p-3 rounded-2xl bg-white/5 border border-white/10 text-white/80 mr-auto max-w-[85%] rounded-tl-none shadow-md">
                <span className="text-base">{selectedRole.emoji}</span>
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                </div>
              </div>
            )}

            {/* Error alerts */}
            {errorStatus && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 font-medium">
                {errorStatus}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* QUICK SUGGESTION PILLS FOR CHILDREN */}
          {currentBook && (
            <div className="p-2.5 border-t border-white/10 bg-white/5 flex gap-1.5 overflow-x-auto select-none">
              <button
                onClick={() => handleQuickQuestion('word')}
                className="py-1.5 px-2.5 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/30 text-amber-200 rounded-full text-[10px] font-bold shrink-0 transition-all cursor-pointer active:scale-95"
              >
                📖 Explain Word
              </button>
              <button
                onClick={() => handleQuickQuestion('next')}
                className="py-1.5 px-2.5 bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/30 text-pink-200 rounded-full text-[10px] font-bold shrink-0 transition-all cursor-pointer active:scale-95"
              >
                🔮 Next Step Idea
              </button>
              <button
                onClick={() => handleQuickQuestion('joke')}
                className="py-1.5 px-2.5 bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/30 text-emerald-200 rounded-full text-[10px] font-bold shrink-0 transition-all cursor-pointer active:scale-95"
              >
                🤪 Tell a Joke
              </button>
              <button
                onClick={() => handleQuickQuestion('gadget')}
                className="py-1.5 px-2.5 bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/30 text-purple-200 rounded-full text-[10px] font-bold shrink-0 transition-all cursor-pointer active:scale-95"
              >
                🛠️ Magic Gadget
              </button>
            </div>
          )}

          {/* CHAT INPUT BAR */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="p-3.5 border-t border-white/10 bg-[#1a1a2e]/95 flex gap-2 h-16 items-center"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Ask ${selectedRole.name.split(' ')[0]} anything...`}
              disabled={isTyping}
              className="flex-1 px-3.5 py-2 border border-white/10 hover:border-white/20 text-xs rounded-2xl focus:outline-none focus:border-indigo-400 bg-white/5 text-white placeholder-white/30"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className={`p-2.5 rounded-xl transition-all shadow-md flex items-center justify-center cursor-pointer ${
                inputText.trim() && !isTyping
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 active:scale-95'
                  : 'bg-white/5 text-white/20 pointer-events-none'
              }`}
            >
              <Send className="w-4 h-4 fill-current" />
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
