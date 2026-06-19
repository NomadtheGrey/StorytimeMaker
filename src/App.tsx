import React, { useState, useEffect } from 'react';
import { Sparkles, Plus, BookOpen } from 'lucide-react';
import { Book, Page } from './types';
import StoryCreator from './components/StoryCreator';
import BookViewer from './components/BookViewer';
import LibraryShelf from './components/LibraryShelf';
import StoryBuddy from './components/StoryBuddy';

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [currentTab, setCurrentTab] = useState<'create' | 'library'>('create');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [bannerSparkle, setBannerSparkle] = useState(true);

  // Load books from local storage on first mount
  useEffect(() => {
    const storedBooks = localStorage.getItem('storytime_books');
    if (storedBooks) {
      try {
        setBooks(JSON.parse(storedBooks));
      } catch (err) {
        console.error('Failed to parse cached library books:', err);
      }
    }
  }, []);

  // Save books to local storage whenever books array changes
  const saveBooksToStorage = (updatedBooks: Book[]) => {
    setBooks(updatedBooks);
    localStorage.setItem('storytime_books', JSON.stringify(updatedBooks));
  };

  const handleUpdateBook = (updatedBook: Book) => {
    // Update active book if it matches
    if (activeBook && activeBook.id === updatedBook.id) {
      setActiveBook(updatedBook);
    }

    // Update in books catalog list
    const updatedBooks = books.map((b) => (b.id === updatedBook.id ? updatedBook : b));
    saveBooksToStorage(updatedBooks);
  };

  const handleDeleteBook = (id: string) => {
    if (confirm('Are you sure you want to discard this storybook? 😢')) {
      const updatedBooks = books.filter((b) => b.id !== id);
      saveBooksToStorage(updatedBooks);
      if (activeBook?.id === id) {
        setActiveBook(null);
      }
    }
  };

  const handleCreateStory = async (options: {
    character: string;
    setting: string;
    genre: string;
    customPrompt: string;
    pagesCount: number;
    voiceName: string;
    imageSize: '1K' | '2K' | '4K';
  }) => {
    setIsLoading(true);
    setLoadingStep('🧙‍♂️ Storyteller Genie is drafting the fairytale script...');

    try {
      // 1. Generate text story
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          character: options.character,
          setting: options.setting,
          genre: options.genre,
          customPrompt: options.customPrompt,
          pagesCount: options.pagesCount,
        }),
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.message || 'Error from generator backend');
      }

      setLoadingStep('✏️ Creating chapters, rhymes, and fairytale scenes...');

      // Build out final book object
      const pagesPayload: Page[] = data.pages.map((p: any) => ({
        pageNumber: p.pageNumber,
        text: p.text,
        imagePrompt: p.imagePrompt,
      }));

      const newBook: Book = {
        id: 'book_' + Date.now(),
        title: data.title || 'Adventure of ' + options.character.split(' ')[0],
        character: options.character,
        setting: options.setting,
        genre: options.genre,
        voiceName: options.voiceName,
        imageSize: options.imageSize,
        pages: pagesPayload,
        createdAt: new Date().toISOString(),
      };

      // Save to library and open BookViewer
      const updatedBooks = [newBook, ...books];
      saveBooksToStorage(updatedBooks);
      setActiveBook(newBook);
      setCurrentTab('library'); // Set tab contextual focus

    } catch (err: any) {
      console.error('Failed to craft storybook:', err);
      alert('Oh no! The magic story spell failed: ' + (err.message || String(err)) + '\nPlease click start again.');
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  return (
    <div className="min-h-screen bg-[#1a1a2e] text-white pb-16 font-sans relative overflow-hidden">
      
      {/* Background Mesh Gradients */}
      <div className="absolute top-[-100px] left-[-100px] w-[600px] h-[600px] bg-purple-600 rounded-full blur-[140px] opacity-35 pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[600px] h-[600px] bg-blue-500 rounded-full blur-[140px] opacity-25 pointer-events-none" />
      <div className="absolute top-[20%] right-[10%] w-[450px] h-[450px] bg-pink-500 rounded-full blur-[120px] opacity-15 pointer-events-none" />
      
      {/* DECORATIVE TOP AMBIENT STRIP */}
      <header className="relative z-10 bg-white/5 backdrop-blur-xl border-b border-white/10 shadow-lg select-none">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500" />
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveBook(null)}>
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white font-extrabold text-2xl shadow-xl rotate-[-2deg] transition-all hover:rotate-0">
              📖
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5 font-sans">
                StoryTime Maker <Sparkles className="w-4.5 h-4.5 text-amber-300 fill-amber-300 animate-pulse" />
              </h1>
              <p className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-widest pl-0.5">
                Aloud Fairytale Reader & drawings
              </p>
            </div>
          </div>

          {/* Core Tab Toggles (Only when not actively reading a book) */}
          {!activeBook && (
            <div className="flex bg-white/5 backdrop-blur-lg border border-white/10 p-1 rounded-full shadow-inner">
              <button
                onClick={() => setCurrentTab('create')}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'create'
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Start Story
              </button>
              
              <button
                onClick={() => setCurrentTab('library')}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  currentTab === 'library'
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Book Shelf ({books.length})
              </button>
            </div>
          )}

          {/* Right quick widget profiles */}
          <div className="hidden md:flex items-center gap-2">
            <span className="text-[10px] font-bold text-white/60 font-mono tracking-wide uppercase px-2.5 py-1 bg-white/10 border border-white/10 rounded-md">
              Kids Lounge Beta 🎈
            </span>
          </div>

        </div>
      </header>

      {/* DETAILED AMBIENT HERO ACCENT (Only on Home View) */}
      {!activeBook && currentTab === 'create' && !isLoading && (
        <div className="max-w-4xl mx-auto px-4 pt-8 text-center animate-fade-in relative z-10 select-none">
          <div className="inline-flex items-center gap-1 bg-indigo-5050 bg-white/10 border border-white/20 text-indigo-200 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
            🐣 Designed Specially For Curious Kids
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight max-w-xl mx-auto">
            Bring Your Crazy Fairytales <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-amber-300 to-indigo-400">
              Straight to Life! 🪄🎨
            </span>
          </h2>
          <p className="text-xs text-white/50 mt-2 max-w-sm mx-auto leading-relaxed">
            Choose characters, pick imaginary worlds, and watch our artificial paints complete a customized voice-narrated book.
          </p>
        </div>
      )}

      {/* CORE DISPLAY ROUTING ELEMENT */}
      <main className="relative z-10">
        {activeBook ? (
          /* Book Reader viewer */
          <BookViewer
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onClose={() => setActiveBook(null)}
          />
        ) : currentTab === 'create' || isLoading ? (
          /* Book options form generator */
          <StoryCreator
            onCreateStory={handleCreateStory}
            isLoading={isLoading}
            loadingStep={loadingStep}
          />
        ) : (
          /* Wood Shelf library overview */
          <LibraryShelf
            books={books}
            onSelectBook={(book) => setActiveBook(book)}
            onDeleteBook={handleDeleteBook}
            onNavigateToCreator={() => setCurrentTab('create')}
          />
        )}
      </main>

      {/* FLOATING TEXT CHAT STORY BUDDY (Rendered only when reading a book) */}
      {activeBook && (
        <StoryBuddy currentBook={activeBook} />
      )}
    </div>
  );
}
