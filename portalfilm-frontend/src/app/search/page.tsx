'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import MovieCard from '@/components/MovieCard';
import { Film } from '@/types';

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams?.get('q') || '';
  
  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [films, setFilms] = useState<Film[]>([]);
  const [filteredFilms, setFilteredFilms] = useState<Film[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch all films
  useEffect(() => {
    const fetchFilms = async () => {
      try {
        setIsLoading(true);
        const res = await fetch('/api/films');
        const data = await res.json();
        setFilms(data.data || []);
      } catch (error) {
        console.error('Error fetching films:', error);
        setFilms([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFilms();
  }, []);

  // Filter films based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredFilms([]);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const results = films.filter(film => 
      film.title.toLowerCase().includes(query) ||
      film.genre?.toLowerCase().includes(query) ||
      film.category_title?.toLowerCase().includes(query) ||
      film.year?.toString().includes(query)
    );

    setFilteredFilms(results);
  }, [searchQuery, films]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setFilteredFilms([]);
    router.push('/search');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black pt-20">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-black/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-6">
          <div className="flex items-center gap-4">
            {/* Back Button */}
            <button
              onClick={() => router.back()}
              className="text-white hover:text-gray-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Search Form */}
            <form onSubmit={handleSearch} className="flex-1 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for movies, series, genres..."
                autoFocus
                className="w-full bg-zinc-900/50 border border-white/10 rounded-xl
                         px-5 py-3 md:py-4 text-base md:text-lg text-white placeholder-gray-400
                         focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent
                         transition-all"
              />
              
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-12 md:right-14 top-1/2 -translate-y-1/2 
                           text-gray-400 hover:text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}

              <button
                type="submit"
                className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 
                         text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {isLoading ? (
          // Loading State
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-gray-400">Loading films...</p>
            </div>
          </div>
        ) : !searchQuery ? (
          // Empty State - No Search Query
          <div className="space-y-12">
            <div className="flex flex-col items-center justify-center min-h-[300px] text-center space-y-4">
              <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">Search for Movies & Series</h2>
              <p className="text-gray-400 max-w-md">
                Find your favorite movies, series, actors, or genres. Start typing in the search bar above.
              </p>
            </div>

            {/* Popular Searches */}
            <div className="space-y-6">
              <h3 className="text-xl md:text-2xl font-bold text-white">Popular Searches</h3>
              <div className="flex flex-wrap gap-2 md:gap-3">
                {['Action', 'Comedy', 'Horror', 'Drama', 'Sci-Fi', 'Romance', 'Thriller', 'Animation', 'Crime', 'Fantasy', 'Adventure', 'Mystery'].map((genre) => (
                  <button
                    key={genre}
                    onClick={() => setSearchQuery(genre)}
                    className="px-4 py-2 bg-zinc-800 hover:bg-red-600 text-gray-300 hover:text-white
                             rounded-lg transition-all text-sm font-medium"
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Trending Categories */}
            <div className="space-y-6">
              <h3 className="text-xl md:text-2xl font-bold text-white">Trending Now</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                {['Marvel Movies', 'Korean Drama', 'Anime', 'Classic Movies', 'Documentary', 'Superhero', 'True Story', 'Based on Novel'].map((trend) => (
                  <button
                    key={trend}
                    onClick={() => setSearchQuery(trend)}
                    className="p-4 bg-zinc-800/50 hover:bg-zinc-800 border border-white/10
                             hover:border-red-600/50 rounded-xl transition-all text-left
                             group"
                  >
                    <h4 className="text-white font-semibold group-hover:text-red-500 transition-colors">
                      {trend}
                    </h4>
                    <p className="text-xs text-gray-400 mt-1">Explore {trend}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : filteredFilms.length === 0 ? (
          // Empty State - No Results
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
            <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">No Results Found</h2>
            <p className="text-gray-400 max-w-md">
              We couldn't find any movies or series matching "<span className="text-white font-semibold">{searchQuery}</span>". 
              Try different keywords.
            </p>
            <button
              onClick={clearSearch}
              className="mt-4 px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold 
                       rounded-lg transition-colors"
            >
              Clear Search
            </button>
          </div>
        ) : (
          // Results
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-white">
                Found <span className="text-red-500">{filteredFilms.length}</span> result{filteredFilms.length !== 1 ? 's' : ''}
              </h2>
              <p className="text-gray-400">
                Searching for: <span className="text-white font-semibold">"{searchQuery}"</span>
              </p>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 
                           gap-3 md:gap-4 lg:gap-5">
              {filteredFilms.map((film, index) => (
                <div key={film.url} className="flex justify-center">
                  <MovieCard data={film} index={index} priority={index < 12} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}