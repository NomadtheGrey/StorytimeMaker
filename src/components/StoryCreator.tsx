import React, { useState } from 'react';
import { Sparkles, Wand2, RefreshCw } from 'lucide-react';
import { Book } from '../types';

interface StoryCreatorProps {
  onCreateStory: (options: {
    character: string;
    setting: string;
    genre: string;
    customPrompt: string;
    pagesCount: number;
    voiceName: string;
    imageSize: '1K' | '2K' | '4K';
  }) => void;
  isLoading: boolean;
  loadingStep: string;
}

const CHARACTERS = [
  { name: 'Leo the Lion 🦁', desc: 'Brave, kind-hearted, and loves helping friends.' },
  { name: 'Luna the Fairy 🧚', desc: 'Curious, sprinkles glitter, and makes magic happen.' },
  { name: 'Barnaby the Space Bunny 🐰', desc: 'Zips around in a rocket, wearing a tiny bubble helmet.' },
  { name: 'Sparky the Dragon 🐉', desc: 'Friendly, sneeze-fires bubbles, and loves roasting marshmallows.' },
  { name: 'Detective Pip 🐿️', desc: 'A tiny squirrel who solves woodland riddles with a tiny magnifying glass.' },
];

const SETTINGS = [
  { name: 'The Cotton Candy Clouds ☁️', mood: 'Dreamy & sweet' },
  { name: 'The Underwater Coral Palace 🏰', mood: 'Wondrous & playful' },
  { name: 'The Whispering Emerald Forest 🌲', mood: 'Magical & leafy' },
  { name: 'The Neon Star Station 🚀', mood: 'Sci-Fi & galactic' },
  { name: 'The Candy Cane Kingdom 🍭', mood: 'Joyous & tasty' },
];

const GENRES = [
  { name: 'Funny Adventure 🤪', desc: 'Packed with giggles, silly slips, and laughter!' },
  { name: 'Magical Quest ✨', desc: 'Spells, friendly wizards, and shiny mystery objects.' },
  { name: 'Cosmic Journey 🌌', desc: 'Flying past asteroids and meeting cosmic creatures.' },
  { name: 'Mystery to Solve 🔍', desc: 'Searching for shiny clues and solving simple Riddles.' },
];

const VOICES = [
  { id: 'Kore', name: 'Kore (Warm & Cheerful 🌟)', gender: 'Female' },
  { id: 'Puck', name: 'Puck (Silly Mischievous Pixie 🧚‍♂️)', gender: 'Male' },
  { id: 'Fenrir', name: 'Fenrir (Wise Wolf Storyteller 🐺)', gender: 'Male' },
  { id: 'Zephyr', name: 'Zephyr (Gentle Caregiver 🌬️)', gender: 'Female' },
  { id: 'Charon', name: 'Charon (Friendly Giant 🧌)', gender: 'Male' },
];

const IMAGE_SIZES: { value: '1K' | '2K' | '4K'; label: string; desc: string }[] = [
  { value: '1K', label: 'Standard (1K 🌟)', desc: 'Beautiful high-contrast standard illustration' },
  { value: '2K', label: 'Detailed (2K ✨)', desc: 'Extra sharp and crisp children\'s prints' },
  { value: '4K', label: 'Super Ultra Sharp (4K 🪐)', desc: 'Extremely vivid fairytale paintings' },
];

export default function StoryCreator({ onCreateStory, isLoading, loadingStep }: StoryCreatorProps) {
  const [selectedChar, setSelectedChar] = useState(CHARACTERS[0].name);
  const [selectedSetting, setSelectedSetting] = useState(SETTINGS[0].name);
  const [selectedGenre, setSelectedGenre] = useState(GENRES[0].name);
  const [customPrompt, setCustomPrompt] = useState('');
  const [pagesCount, setPagesCount] = useState(3);
  const [voiceName, setVoiceName] = useState('Kore');
  const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateStory({
      character: selectedChar,
      setting: selectedSetting,
      genre: selectedGenre,
      customPrompt,
      pagesCount,
      voiceName,
      imageSize,
    });
  };

  const setRandomOptions = () => {
    const randomChar = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].name;
    const randomSetting = SETTINGS[Math.floor(Math.random() * SETTINGS.length)].name;
    const randomGenre = GENRES[Math.floor(Math.random() * GENRES.length)].name;
    const randomPages = [3, 5, 8][Math.floor(Math.random() * 3)];
    const randomVoice = VOICES[Math.floor(Math.random() * VOICES.length)].id;
    
    setSelectedChar(randomChar);
    setSelectedSetting(randomSetting);
    setSelectedGenre(randomGenre);
    setPagesCount(randomPages);
    setVoiceName(randomVoice);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] p-8 text-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-[40px] shadow-2xl max-w-2xl mx-auto my-8 animate-fade-in relative overflow-hidden text-white">
        {/* Playful backgrounds */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-pink-400 via-amber-300 to-indigo-400 animate-pulse" />
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl opacity-70" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-pink-500/10 rounded-full blur-2xl opacity-70" />

        <div className="p-4 bg-white/10 backdrop-blur-lg border border-white/20 rounded-full text-indigo-300 animate-spin mb-6">
          <Wand2 className="w-12 h-12" />
        </div>
        
        <h3 className="text-2xl font-bold text-white mb-2 font-sans tracking-tight">
          Mixing the Magical Ink... 🧪✨
        </h3>
        
        <p className="text-white/60 mb-6 text-sm max-w-md leading-relaxed">
          Our friendly story fairies are setting up characters, writing rhymes, and coloring amazing drawings just for you.
        </p>

        {/* Loading status card */}
        <div className="px-6 py-4 bg-white/5 border border-white/10 rounded-2xl w-full max-w-md font-mono text-xs text-indigo-200 mb-4 animate-pulse">
          {loadingStep}
        </div>

        <div className="flex gap-1.5 justify-center">
          <span className="w-2.5 h-2.5 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2.5 h-2.5 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    );
  }

  return (
    <div id="story-creator-form" className="bg-white/10 backdrop-blur-md border border-white/20 rounded-[40px] p-6 md:p-8 max-w-4xl mx-auto my-8 relative overflow-hidden shadow-2xl text-white">
      {/* Whimsical Header Decors */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-500/20 rounded-full blur-xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-indigo-500/20 rounded-full blur-xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 relative z-10">
        <div>
          <h2 className="text-3xl font-extrabold text-white font-sans tracking-tight mb-1 flex items-center gap-2">
            Create a Story Adventure! <Sparkles className="w-7 h-7 text-amber-300 fill-amber-300/30 animate-pulse" />
          </h2>
          <p className="text-sm text-white/60">Pick some fun ingredients or click surprise me to write a one-of-a-kind fairytale!</p>
        </div>
        
        <button
          type="button"
          onClick={setRandomOptions}
          className="flex items-center gap-1.5 px-4 py-2 border border-white/20 text-indigo-200 hover:text-white bg-white/5 hover:bg-white/10 rounded-full text-xs font-semibold uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Surprise Me! 🎲
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
        {/* CHARACTER SELECTION */}
        <div>
          <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-3">
            1. Who is the Hero? 🦸‍♂️🐾
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            {CHARACTERS.map((char) => (
              <button
                key={char.name}
                type="button"
                onClick={() => setSelectedChar(char.name)}
                className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between h-28 cursor-pointer ${
                  selectedChar === char.name
                    ? 'border-pink-500 bg-white/15 shadow-lg shadow-pink-500/20 scale-[1.02] text-white'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-white/80'
                }`}
              >
                <span className="text-3xl filter drop-shadow-sm">{char.name.split(' ').pop()}</span>
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">
                    {char.name.substring(0, char.name.length - 2)}
                  </h4>
                  <p className={`text-[10px] line-clamp-2 mt-0.5 leading-tight ${selectedChar === char.name ? 'text-white/80' : 'text-white/40'}`}>{char.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* SETTING SELECTION */}
        <div>
          <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2.5">
            2. Where does it happen? 🗺️🏝️
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            {SETTINGS.map((set) => (
              <button
                key={set.name}
                type="button"
                onClick={() => setSelectedSetting(set.name)}
                className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between h-24 cursor-pointer ${
                  selectedSetting === set.name
                    ? 'border-amber-400 bg-white/15 shadow-lg shadow-amber-400/25 scale-[1.02] text-white'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-white/80'
                }`}
              >
                <span className="text-2xl filter drop-shadow-sm">{set.name.split(' ').pop()}</span>
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">
                    {set.name.substring(0, set.name.length - 2)}
                  </h4>
                  <p className={`text-[10px] line-clamp-1 mt-0.5 ${selectedSetting === set.name ? 'text-white/80' : 'text-white/40'}`}>{set.mood}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* GENRE AND DETAILS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* GENRE SELECTION */}
          <div className="md:col-span-2">
            <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2.5">
              3. Adventure Type 🧭🎭
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GENRES.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setSelectedGenre(g.name)}
                  className={`p-3 rounded-xl text-left border transition-all flex items-center gap-3 cursor-pointer ${
                    selectedGenre === g.name
                      ? 'border-indigo-400 bg-white/15 shadow-md text-white'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 text-white/80'
                  }`}
                >
                  <span className="text-2xl">{g.name.split(' ').pop()}</span>
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      {g.name.substring(0, g.name.length - 2)}
                    </h4>
                    <p className={`text-[10px] leading-tight mt-0.5 ${selectedGenre === g.name ? 'text-white/80' : 'text-white/40'}`}>{g.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* PAGE LENGTH SELECTOR */}
          <div>
            <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2.5">
              4. Book Length 📖📏
            </label>
            <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1">
              {[3, 5, 8].map((length) => (
                <button
                  key={length}
                  type="button"
                  onClick={() => setPagesCount(length)}
                  className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    pagesCount === length
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {length === 3 ? 'Short (3)' : length === 5 ? 'Medium (5)' : 'Long (8)'}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-white/45 mt-2 leading-tight pl-1">
              Short books write quickly, while Long books let the fairytale reach deep epic levels.
            </p>
          </div>
        </div>

        {/* IMAGE SIZE & NARRATOR SPEECH MODAL AFFORDANCES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* SPEECH VOICE NARRATOR */}
          <div>
            <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2 w-full">
              5. Choose Your Narrator 🗣️🎙️
            </label>
            <div className="relative">
              <select
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value)}
                className="w-full bg-[#1a1a2e]/90 text-white border border-white/20 hover:border-white/35 py-2.5 px-3 rounded-2xl text-xs font-semibold focus:outline-none focus:border-indigo-400 transition-all cursor-pointer"
              >
                {VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-[#1a1a2e]/95 text-white">
                    {voice.name}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[10px] text-white/45 mt-1.5 leading-tight pl-1">
              Every page is converted to crystal clear speech so you can listen along comfortably!
            </p>
          </div>

          {/* IMAGE SIZE AFFORDANCE */}
          <div>
            <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2">
              6. Illustration Sharpness 🎨🖼️
            </label>
            <div className="flex bg-white/5 rounded-2xl p-1 border border-white/10">
              {IMAGE_SIZES.map((is) => (
                <button
                  key={is.value}
                  type="button"
                  onClick={() => setImageSize(is.value)}
                  className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    imageSize === is.value
                      ? 'bg-indigo-500 text-white shadow-lg'
                      : 'text-white/60 hover:text-white'
                  }`}
                  title={is.desc}
                >
                  {is.value}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-indigo-300 font-medium mt-1.5 pl-1 leading-tight flex items-center gap-1">
              <span>🌟</span>
              <span>
                Using {imageSize === '1K' ? '1K Pixel' : imageSize === '2K' ? '2K HD' : '4K Ultra High Detail'} illustrations.
              </span>
            </p>
          </div>
        </div>

        {/* CUSTOM PROMPT FIELD */}
        <div className="pt-2">
          <label className="block text-xs font-black text-indigo-300 uppercase tracking-widest mb-2">
            7. Got a fun custom twist? (Optional) 🧠🚀
          </label>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Example: The dragon is scared of ladybugs, or Barnaby learns to share his cookies..."
            className="w-full px-4 py-3 bg-white/5 border border-white/10 hover:border-white/20 rounded-2xl text-xs text-white placeholder-white/30 focus:outline-none focus:border-indigo-400 transition-all resize-none h-20"
          />
        </div>

        {/* SUBMIT BUTTON */}
        <div className="pt-4 flex justify-center">
          <button
            type="submit"
            className="w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white font-extrabold text-base rounded-full shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 hover:scale-[1.03] transition-all flex items-center justify-center gap-2 tracking-wide active:scale-95 cursor-pointer border border-white/20"
          >
            <Wand2 className="w-5 h-5 animate-pulse" /> START THE MAGIC MACHINE! ✨📖
          </button>
        </div>
      </form>
    </div>
  );
}
