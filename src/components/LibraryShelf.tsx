import React from 'react';
import { Book as BookIcon, Calendar, Compass, User, Trash2, ArrowRight } from 'lucide-react';
import { Book } from '../types';

interface LibraryShelfProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
  onNavigateToCreator: () => void;
}

export default function LibraryShelf({ books, onSelectBook, onDeleteBook, onNavigateToCreator }: LibraryShelfProps) {
  return (
    <div className="max-w-5xl mx-auto my-8 animate-fade-in px-4">
      {/* Decorative Title */}
      <div className="text-center mb-8">
        <h3 className="text-2xl font-extrabold text-white tracking-tight flex items-center justify-center gap-1.5 font-sans">
          📚 My Magical Library Shelf 🪵✨
        </h3>
        <p className="text-sm text-white/60 mt-1 max-w-md mx-auto leading-relaxed">
          Here is where all your created stories are kept safe. Grab a book off the wooden shelf to read and listen again!
        </p>
      </div>

      {books.length === 0 ? (
        /* Empty Shelf welcoming card */
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[40px] p-10 text-center max-w-xl mx-auto shadow-2xl">
          <BookIcon className="w-14 h-14 text-pink-400 mx-auto mb-4 animate-pulse" />
          <h4 className="text-lg font-bold text-white">The library is empty!</h4>
          <p className="text-xs text-white/50 mt-1 mb-5 max-w-xs mx-auto leading-relaxed">
            No fairytales have been created yet. Launch the magic story machine above to craft your first illustrated story!
          </p>
          <button
            onClick={onNavigateToCreator}
            className="px-6 py-2.5 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white font-bold text-xs rounded-full shadow-lg shadow-indigo-500/25 hover:scale-[1.03] transition-all cursor-pointer active:scale-95"
          >
            Create My First Illustrated Book 🪄
          </button>
        </div>
      ) : (
        /* The Shelf Grid with Wooden aesthetic accents */
        <div className="relative">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 relative z-10 animate-fade-in">
            {books.map((book) => {
              // Extract emoji representing the character
              const emojiChar = book.character.split(' ').pop() || '📖';

              return (
                <div
                  key={book.id}
                  className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 shadow-2xl flex flex-col justify-between hover:border-white/30 hover:shadow-indigo-500/10 transition-all hover:-translate-y-1 relative"
                >
                  <div>
                    {/* Header: Book emoji launcher / date */}
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="w-10 h-10 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-xl filter drop-shadow-sm">
                        {emojiChar}
                      </div>

                      <span className="text-[9px] font-bold text-white/60 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md font-mono flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-indigo-300" />
                        {new Date(book.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Book Title */}
                    <h4 className="text-sm font-extrabold text-white font-sans tracking-tight leading-tight line-clamp-2 md:h-10 mb-3">
                      {book.title}
                    </h4>

                    {/* Ingredients summary */}
                    <div className="space-y-1.5 mb-4 border-t border-white/10 pt-3">
                      <div className="flex items-center gap-2 text-[10px] text-white/50">
                        <User className="w-3.5 h-3.5 text-pink-400" />
                        <span className="truncate leading-none">Hero: <b className="text-white font-bold">{book.character.replace(/ \p{Emoji}/u, '')}</b></span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-white/50">
                        <Compass className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="truncate leading-none">World: <b className="text-white font-bold">{book.setting.replace(/ \p{Emoji}/u, '')}</b></span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center gap-2 border-t border-white/10 pt-3 mt-1.5 w-full">
                    <button
                      onClick={() => onSelectBook(book)}
                      className="flex-1 py-2 px-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-[10px] font-extrabold shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1 cursor-pointer hover:scale-[1.02] active:scale-95 transition-all"
                    >
                      Read Aloud <ArrowRight className="w-3 h-3" />
                    </button>
                    
                    <button
                      onClick={() => onDeleteBook(book.id)}
                      className="p-2 border border-white/10 text-white/50 hover:text-pink-400 hover:bg-white/5 rounded-xl transition-all cursor-pointer active:scale-90"
                      title="Discard book"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Plaque graphic accent representing the library shelf */}
          <div className="h-4 bg-gradient-to-b from-amber-800/80 to-amber-950/80 border-b border-white/10 w-full rounded-full shadow-lg mt-5 shrink-0 backdrop-blur-md" />
          <div className="h-2 bg-gradient-to-b from-black/20 to-transparent w-[96%] mx-auto opacity-30 select-none pointer-events-none" />
        </div>
      )}
    </div>
  );
}
