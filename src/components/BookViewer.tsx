import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Play, Pause, RotateCcw, Volume2, Sparkles, Image as ImageIcon, BookOpen, Clock, AlertCircle } from 'lucide-react';
import { Book, Page } from '../types';

interface BookViewerProps {
  book: Book;
  onUpdateBook: (updatedBook: Book) => void;
  onClose: () => void;
}

export default function BookViewer({ book, onUpdateBook, onClose }: BookViewerProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [imageUrlError, setImageUrlError] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activePage = book.pages[currentPage];

  // Load / Play audio when page changes
  useEffect(() => {
    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (activePage) {
      // If we don't have audio for this page yet, fetch it automatically
      if (!activePage.audioBase64 && !activePage.audioLoading) {
        fetchTTSForPage(currentPage);
      } else if (activePage.audioBase64) {
        // Auto-play when turning to pre-fetched page
        playAudio(activePage.audioBase64);
      }
    }

    // Cleanup on unmount or page change
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentPage, book.id]);

  const fetchTTSForPage = async (pageIdx: number) => {
    const pageToFetch = book.pages[pageIdx];
    if (!pageToFetch || pageToFetch.audioLoading) return;

    // Set loading state in parent book entity
    const updatedPages = [...book.pages];
    updatedPages[pageIdx] = { ...pageToFetch, audioLoading: true };
    onUpdateBook({ ...book, pages: updatedPages });

    try {
      const response = await fetch('/api/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: pageToFetch.text,
          voiceName: book.voiceName,
        }),
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.message || 'Error from TTS api');
      }

      // Save audio to page
      const finalPages = [...book.pages];
      finalPages[pageIdx] = {
        ...pageToFetch,
        audioBase64: data.audioBase64,
        audioLoading: false,
      };
      
      onUpdateBook({ ...book, pages: finalPages });

      // If we are still on the same page, play it right away
      if (currentPage === pageIdx) {
        playAudio(data.audioBase64);
      }
    } catch (err: any) {
      console.error('Failed to retrieve speech narration:', err);
      // Clean loading state
      const failedPages = [...book.pages];
      failedPages[pageIdx] = { ...pageToFetch, audioLoading: false };
      onUpdateBook({ ...book, pages: failedPages });
    }
  };

  const fetchImageForPage = async (pageIdx: number) => {
    const pageToFetch = book.pages[pageIdx];
    if (!pageToFetch || pageToFetch.imageLoading) return;

    // Set loading state
    const updatedPages = [...book.pages];
    updatedPages[pageIdx] = { ...pageToFetch, imageLoading: true };
    onUpdateBook({ ...book, pages: updatedPages });
    setImageUrlError(null);

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: pageToFetch.imagePrompt,
          imageSize: book.imageSize,
        }),
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.message || 'Error generating image');
      }

      // Save base64 image URL to page
      const finalPages = [...book.pages];
      finalPages[pageIdx] = {
        ...pageToFetch,
        imageUrl: data.imageUrl,
        imageLoading: false,
      };

      onUpdateBook({ ...book, pages: finalPages });
    } catch (err: any) {
      console.error('Failed to create illustration:', err);
      setImageUrlError(err.message || 'Illustrator went to nap! Click to retry.');
      const failedPages = [...book.pages];
      failedPages[pageIdx] = { ...pageToFetch, imageLoading: false };
      onUpdateBook({ ...book, pages: failedPages });
    }
  };

  // Trigger lazy image load if image is missing but not currently loading
  useEffect(() => {
    if (activePage && !activePage.imageUrl && !activePage.imageLoading && !imageUrlError) {
      fetchImageForPage(currentPage);
    }
  }, [currentPage, activePage?.imageUrl, imageUrlError]);

  const playAudio = (base64Wav: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const audioUrl = `data:audio/wav;base64,${base64Wav}`;
    audioRef.current = new Audio(audioUrl);
    
    audioRef.current.play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch((e) => {
        console.error('Playback failed:', e);
        setIsPlaying(false);
      });

    audioRef.current.onended = () => {
      setIsPlaying(false);
    };
  };

  const handlePlayPause = () => {
    // 1. Standard Audio Base64 Playback Flow
    if (activePage?.audioBase64) {
      if (!audioRef.current) {
        playAudio(activePage.audioBase64);
        return;
      }

      if (audioRef.current) {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          audioRef.current.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      }
      return;
    }

    // 2. Browser SpeechSynthesis Fallback if TTS server fails or isn't populated
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        window.speechSynthesis.cancel(); // Clear any playing voice
        
        const textToSpeak = activePage?.text || '';
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        
        // Optimised specifically for children's storytelling experience
        utterance.rate = 0.90; // Slightly slower, pacing matching bedtime reading
        utterance.pitch = 1.15; // Whimsical, light, fairytale warmth
        
        utterance.onend = () => {
          setIsPlaying(false);
        };
        utterance.onerror = (e) => {
          console.error("SpeechSynthesis error:", e);
          setIsPlaying(false);
        };

        // Attempt to find a warm, expressive English voice if possible
        const voices = window.speechSynthesis.getVoices();
        const customVoice = voices.find(v => 
          v.lang.startsWith('en') && 
          (v.name.toLowerCase().includes('natural') || v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('siri'))
        );
        if (customVoice) {
          utterance.voice = customVoice;
        }

        setIsPlaying(true);
        window.speechSynthesis.speak(utterance);
      }
    } else {
      console.warn("Speech Synthesis is not supported in this browser.");
    }
  };

  const handleRestartAudio = () => {
    if (activePage?.audioBase64) {
      playAudio(activePage.audioBase64);
    } else {
      // Re-trigger synthesis or fetch TTS
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
        setTimeout(() => handlePlayPause(), 100);
      } else {
        fetchTTSForPage(currentPage);
      }
    }
  };

  const handleNextPage = () => {
    if (currentPage < book.pages.length - 1) {
      setCurrentPage((prev) => prev + 1);
    } else {
      setIsCompleted(true);
      // Clean up audio immediately on completion screen entry
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleReread = () => {
    setIsCompleted(false);
    setCurrentPage(0);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  };

  const handleDownloadStory = () => {
    try {
      const bookText = `===========================================
📖 FAIRYTALE BOOK: ${book.title.toUpperCase()}
===========================================
Created: ${new Date(book.createdAt).toLocaleDateString()}
Hero: ${book.character}
World: ${book.setting}
Genre: ${book.genre}
Quality: ${book.imageSize}

-------------------------------------------
STORYBOOK CHAPTERS:
-------------------------------------------
${book.pages.map((p, idx) => `[Page ${idx + 1}]
${p.text}

[Magic Drawing Concept]: "${p.imagePrompt}"
-------------------------------------------`).join('\n\n')}

Created with StoryTime Maker 🎈✨`;

      const blob = new Blob([bookText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeTitle = book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `fairytale-${safeTitle || 'storybook'}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download story file:", err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto my-8 animate-fade-in px-4">
      {/* Upper Book Header Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-4 py-2 border border-white/20 text-indigo-200 hover:text-white hover:bg-white/10 bg-white/5 rounded-full text-xs font-bold transition-all shadow-md cursor-pointer active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" /> Magical Bookshelf
        </button>

        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-5 py-2.5 rounded-full shadow-lg border border-white/15">
          <BookOpen className="w-4 h-4 text-pink-400" />
          <span className="text-xs font-extrabold text-white">
            {book.title}
          </span>
        </div>

        <div className="text-xs font-bold text-white/70 bg-white/5 px-4 py-1.5 rounded-full border border-white/10 shadow-inner font-mono">
          {isCompleted ? "✨ All Done!" : `Page ${currentPage + 1} of ${book.pages.length}`}
        </div>
      </div>

      {isCompleted ? (
        <div className="bg-white/10 backdrop-blur-xl border border-white/25 rounded-[40px] shadow-2xl p-8 md:p-12 text-center relative overflow-hidden animate-fade-in max-w-3xl mx-auto my-6 select-none leading-none">
          {/* Rainbow splash bubble rings */}
          <div className="absolute top-[-50px] left-[-30px] w-56 h-56 bg-pink-500 rounded-full blur-[100px] opacity-35" />
          <div className="absolute bottom-[-50px] right-[-30px] w-56 h-56 bg-indigo-500 rounded-full blur-[100px] opacity-35" />

          {/* Majestic golden celebratory medal crown badge */}
          <div className="relative z-10">
            <div className="w-24 h-24 bg-white/15 border-2 border-amber-300 rounded-[28px] flex items-center justify-center text-5xl mx-auto mb-6 shadow-2xl rotate-[-3deg] transition-all hover:rotate-0 animate-[bounce_2s_infinite]">
              👑
            </div>
            
            <h3 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-amber-300 to-indigo-400 tracking-tight leading-tight">
              ✨ Fairytale Spell Completed! ✨
            </h3>
            
            <p className="text-sm text-indigo-100 max-w-md mx-auto mt-3 leading-relaxed font-medium">
              The adventure of <span className="font-extrabold text-amber-300">{book.character.replace(/ \p{Emoji}/u, '')}</span> has ended beautifully. Your imagination is a real magic wand! 🪄💖
            </p>

            {/* Fairytale Book Certificate Sticker */}
            <div className="my-8 p-6 bg-white/5 border border-white/10 rounded-3xl max-w-md mx-auto text-left space-y-3 shadow-inner">
              <span className="font-extrabold text-[10px] text-indigo-300 uppercase tracking-widest block font-mono">Storybook Certificate</span>
              <div className="font-black text-white text-base truncate">📖 {book.title}</div>
              
              <div className="grid grid-cols-2 gap-4 text-xs text-white/70 pt-3 border-t border-white/5 font-mono">
                <div>
                  <span className="block text-[9px] text-white/40 uppercase">My Hero</span>
                  <span className="font-bold text-white truncate block">{book.character}</span>
                </div>
                <div>
                  <span className="block text-[9px] text-white/40 uppercase">Magical Setting</span>
                  <span className="font-bold text-teal-300 truncate block">{book.setting}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-emerald-400 font-bold">
                <span className="flex items-center gap-1">🛡️ Auto-Saved in Magical Bookshelf</span>
                <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/25 rounded-md text-[9px]">SECURE</span>
              </div>
            </div>

            {/* Call To Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
              <button
                onClick={handleReread}
                className="w-full sm:flex-1 py-3.5 px-6 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 hover:opacity-95 text-white font-extrabold text-xs rounded-full shadow-lg shadow-indigo-500/20 hover:scale-[1.03] transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Reread Story
              </button>

              <button
                onClick={handleDownloadStory}
                className="w-full sm:flex-1 py-3.5 px-6 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-extrabold text-xs rounded-full shadow-md hover:scale-[1.03] transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                📥 Save & Download Text
              </button>
            </div>

            <button
              onClick={onClose}
              className="mt-8 text-xs text-indigo-300 hover:text-white font-bold underline transition-colors block mx-auto cursor-pointer"
            >
              🚪 Return to Magical Bookshelf
            </button>
          </div>
        </div>
      ) : (
        /* TWO-COLUMN BOOK LAYOUT (ALBUM SHELL) */
        <div className="bg-white/10 backdrop-blur-xl border border-white/25 rounded-[40px] shadow-2xl p-6 md:p-8 relative overflow-hidden">
          {/* Binder Ring Spine simulation for large screens */}
          <div className="hidden md:block absolute left-1/2 top-4 bottom-4 w-0.5 bg-gradient-to-r from-white/10 via-white/20 to-white/10 z-10 rounded-full shadow-inner transform -translate-x-1/2" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 relative flex-1">
            
            {/* LEFT SIDE: BESPOKE ILLUSTRATION */}
            <div className="flex flex-col justify-start">
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden border-4 border-white/15 shadow-2xl bg-white/5 flex items-center justify-center group font-sans leading-none">
                
                {activePage?.imageUrl ? (
                  <img
                    src={activePage.imageUrl}
                    alt={`Illustration for page ${currentPage + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                ) : activePage?.imageLoading ? (
                  <div className="flex flex-col items-center justify-center p-6 text-center text-white">
                    <div className="relative w-16 h-16 mb-4">
                      <span className="absolute inset-0 border-4 border-pink-500/20 rounded-full animate-pulse" />
                      <span className="absolute inset-0 border-4 border-indigo-400 rounded-full border-t-transparent animate-spin" />
                      <ImageIcon className="absolute inset-0 m-auto w-6 h-6 text-indigo-300 animate-bounce" />
                    </div>
                    <h4 className="text-xs font-bold text-white animate-pulse">Fairytale Artist Painting... 🎨🖌️</h4>
                    <p className="text-[10px] text-white/50 max-w-xs mt-1.5 leading-snug">
                      Designing details at {book.imageSize} resolution. Generative paints dry super fast!
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center text-white">
                    <AlertCircle className="w-10 h-10 text-amber-300 mb-2 animate-bounce" />
                    <h4 className="text-xs font-bold text-white">No Painting Yet</h4>
                    <p className="text-[10px] text-white/60 max-w-xs mt-1.5 mb-3 leading-snug font-sans">
                      {imageUrlError || "The story easel is empty. Click below to paint this page now!"}
                    </p>
                    <button
                      onClick={() => fetchImageForPage(currentPage)}
                      className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-full text-[10px] font-bold shadow-lg transition-all cursor-pointer"
                    >
                      🎨 Retake Drawing ({book.imageSize})
                    </button>
                  </div>
                )}

                {/* Resolution Tag Badge shown over the image */}
                {activePage?.imageUrl && (
                  <div className="absolute top-3 right-3 bg-white/15 backdrop-blur-md shadow border border-white/20 text-[9px] font-extrabold text-white px-2.5 py-1 rounded-full uppercase tracking-widest pointer-events-none">
                    {book.imageSize} High Detail
                  </div>
                )}
              </div>

              {/* Optional Description / Prompt reveal for curious kids */}
              {activePage?.imagePrompt && (
                <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/10 text-[10px] text-white/50 select-none">
                  <span className="font-bold text-indigo-300 uppercase tracking-wider block mb-1">💡 What the AI visualizes:</span>
                  "{activePage.imagePrompt}"
                </div>
              )}
            </div>

            {/* RIGHT SIDE: TEXT & VOICE SPEECH READER */}
            <div className="flex flex-col justify-between min-h-[320px] font-sans">
              {/* Story Paragraph Section */}
              <div className="space-y-6 pt-4 text-white">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-pink-400 fill-pink-400/20 animate-pulse" />
                  <span className="text-[10px] font-extrabold text-pink-300 uppercase tracking-widest font-mono">
                    Fairytale Scene
                  </span>
                </div>
                
                <p className="text-lg md:text-xl font-bold text-white leading-relaxed tracking-wide select-text">
                  {activePage?.text}
                </p>
              </div>

              {/* Speaking Narration Control Hub */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mt-6 leading-none">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-full ${isPlaying ? 'bg-amber-400 text-white animate-bounce' : 'bg-white/10 text-indigo-300'}`}>
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="text-[11px] font-bold text-white">Narrated Story Voice</h5>
                      <p className="text-[9px] text-indigo-300 font-extrabold uppercase tracking-wider">Voice: {book.voiceName}</p>
                    </div>
                  </div>

                  {/* Animated Voice Waves when playing */}
                  {isPlaying && (
                    <div className="flex items-end gap-0.5 h-6">
                      <span className="w-0.5 bg-indigo-400 rounded-full animate-[pulse_0.4s_infinite]" style={{ height: '60%' }} />
                      <span className="w-0.5 bg-indigo-400 rounded-full animate-[pulse_0.6s_infinite]" style={{ height: '100%', animationDelay: '100ms' }} />
                      <span className="w-0.5 bg-indigo-400 rounded-full animate-[pulse_0.5s_infinite]" style={{ height: '40%', animationDelay: '200ms' }} />
                      <span className="w-0.5 bg-indigo-400 rounded-full animate-[pulse_0.7s_infinite]" style={{ height: '80%', animationDelay: '300ms' }} />
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2.5">
                  {activePage?.audioLoading ? (
                    <div className="text-xs text-indigo-300 font-bold animate-pulse flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                      Tuning fairy string instruments... 🎻
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={handlePlayPause}
                        className={`flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer ${
                          isPlaying
                            ? 'bg-amber-500 text-white hover:bg-amber-600 active:scale-95'
                            : 'bg-indigo-500 hover:bg-indigo-600 text-white active:scale-95'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" /> {activePage?.audioBase64 ? "Narrate Outloud" : "Read Aloud (Reader Voice)"}
                          </>
                        )}
                      </button>

                      <button
                        onClick={handleRestartAudio}
                        className="p-2 border border-white/10 hover:border-white/20 hover:bg-white/5 rounded-xl text-white/80 transition-all shadow-md active:scale-90 cursor-pointer animate-none"
                        title="Replay from the start / Regenerate Audio"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Turn Page Bookmarks Ribbon */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 0}
              className={`w-full sm:w-auto px-5 py-3 rounded-full font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                currentPage === 0
                  ? 'bg-white/5 text-white/20 pointer-events-none border border-white/5 shadow-none'
                  : 'bg-white/10 border border-white/20 text-indigo-200 hover:bg-white/15 hover:text-white active:scale-95'
              }`}
            >
              <ArrowLeft className="w-4 h-4" /> Read Prev Page
            </button>

            <div className="flex gap-1.5">
              {book.pages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIsCompleted(false);
                    setCurrentPage(idx);
                  }}
                  className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-all ${
                    idx === currentPage 
                      ? 'w-7 bg-indigo-500' 
                      : 'bg-white/20 hover:bg-white/40'
                  }`}
                  title={`Jump to Page ${idx + 1}`}
                />
              ))}
            </div>

            <button
              onClick={handleNextPage}
              className="w-full sm:w-auto px-5 py-3 rounded-full font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-indigo-600 text-white hover:bg-indigo-500 active:scale-95"
            >
              {currentPage === book.pages.length - 1 ? (
                <>
                  Complete Story! 🎉
                </>
              ) : (
                <>
                  Read Next Page <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
