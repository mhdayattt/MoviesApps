'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Genre {
  name: string;
  url: string;
  slug: string;
}

interface Year {
  year: string;
  url: string;
}

interface SeriesCategory {
  name: string;
  url: string;
  slug: string;
}

export default function Navbar() {
  const [showGenres, setShowGenres] = useState(false);
  const [showYears, setShowYears] = useState(false);
  const [showSeries, setShowSeries] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [years, setYears] = useState<Year[]>([]);
  const [seriesCategories, setSeriesCategories] = useState<SeriesCategory[]>([]);
  const [isLoadingGenres, setIsLoadingGenres] = useState(false);
  const [isLoadingYears, setIsLoadingYears] = useState(false);
  const [isLoadingSeries, setIsLoadingSeries] = useState(false);
  const router = useRouter();

  // Fetch genres dari API
  useEffect(() => {
    const fetchGenres = async () => {
      setIsLoadingGenres(true);
      try {
        const response = await fetch('http://localhost:5000/api/genres');
        const data = await response.json();
        if (data.success && data.data) {
          setGenres(data.data);
        }
      } catch (error) {
        console.error('Error fetching genres:', error);
      } finally {
        setIsLoadingGenres(false);
      }
    };

    fetchGenres();
  }, []);

  // Fetch years dari API
  useEffect(() => {
    const fetchYears = async () => {
      setIsLoadingYears(true);
      try {
        const response = await fetch('http://localhost:5000/api/years');
        const data = await response.json();
        if (data.success && data.data) {
          setYears(data.data);
        }
      } catch (error) {
        console.error('Error fetching years:', error);
      } finally {
        setIsLoadingYears(false);
      }
    };

    fetchYears();
  }, []);

  // Fetch series categories dari API
  useEffect(() => {
    const fetchSeriesCategories = async () => {
      setIsLoadingSeries(true);
      try {
        const response = await fetch('http://localhost:5000/api/series-categories');
        const data = await response.json();
        if (data.success && data.data) {
          setSeriesCategories(data.data);
        }
      } catch (error) {
        console.error('Error fetching series categories:', error);
      } finally {
        setIsLoadingSeries(false);
      }
    };

    fetchSeriesCategories();
  }, []);

  const handleGenreClick = (genreSlug: string) => {
    router.push(`/genre/${genreSlug}`);
    setShowGenres(false);
  };

  const handleYearClick = (year: string) => {
    router.push(`/year/${year}`);
    setShowYears(false);
  };

  const handleSeriesClick = (slug: string) => {
    router.push(`/series/${slug}`);
    setShowSeries(false);
  };

  const handleSearchClick = () => {
    router.push('/search');
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-gradient-to-b from-black/95 via-black/80 to-transparent 
                   backdrop-blur-md transition-all duration-300">
      <div className="flex items-center justify-between px-4 md:px-8 lg:px-12 py-3 md:py-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 md:gap-8">
          <h1 className="text-xl md:text-2xl lg:text-3xl font-extrabold text-red-600 
                         tracking-tighter cursor-pointer hover:text-red-500 
                         transition-colors duration-300">
            LK21<span className="text-white font-light">CLONE</span>
          </h1>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <Link href="/" className="text-white hover:text-gray-300 transition-colors">
            Home
          </Link>

          {/* Series Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowSeries(!showSeries)}
              className="text-gray-300 hover:text-white transition-colors flex items-center gap-1"
            >
              Series
              <svg className={`w-4 h-4 transition-transform ${showSeries ? 'rotate-180' : ''}`}
                fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {showSeries && (
              <div className="absolute top-full mt-2 bg-black/95 backdrop-blur-xl 
                             rounded-xl shadow-2xl border border-white/10 
                             min-w-[280px] max-h-[400px] overflow-y-auto
                             scrollbar-thin scrollbar-thumb-red-600 scrollbar-track-zinc-800">
                <div className="grid grid-cols-1 gap-1 p-2">
                  {isLoadingSeries ? (
                    <div className="text-center py-4 text-gray-400">Loading...</div>
                  ) : (
                    seriesCategories.map((cat) => (
                      <button
                        key={cat.slug}
                        onClick={() => handleSeriesClick(cat.slug)}
                        className="text-left px-4 py-2.5 text-gray-300 hover:text-white 
                                 hover:bg-red-600/20 rounded-lg transition-all duration-200
                                 text-sm font-medium"
                      >
                        {cat.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <Link href="/my-list" className="text-gray-300 hover:text-white transition-colors">
            My List
          </Link>

          {/* Genre Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowGenres(!showGenres)}
              className="text-gray-300 hover:text-white transition-colors flex items-center gap-1"
            >
              Genre
              <svg className={`w-4 h-4 transition-transform ${showGenres ? 'rotate-180' : ''}`}
                fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {showGenres && (
              <div className="absolute top-full mt-2 bg-black/95 backdrop-blur-xl 
                             rounded-xl shadow-2xl border border-white/10 
                             min-w-[280px] max-h-[400px] overflow-y-auto
                             scrollbar-thin scrollbar-thumb-red-600 scrollbar-track-zinc-800">
                <div className="grid grid-cols-2 gap-1 p-2">
                  {isLoadingGenres ? (
                    <div className="col-span-2 text-center py-4 text-gray-400">Loading...</div>
                  ) : (
                    genres.map((genre) => (
                      <button
                        key={genre.slug}
                        onClick={() => handleGenreClick(genre.slug)}
                        className="text-left px-4 py-2.5 text-gray-300 hover:text-white 
                                 hover:bg-red-600/20 rounded-lg transition-all duration-200
                                 text-sm font-medium"
                      >
                        {genre.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Years Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowYears(!showYears)}
              className="text-gray-300 hover:text-white transition-colors flex items-center gap-1"
            >
              Years
              <svg className={`w-4 h-4 transition-transform ${showYears ? 'rotate-180' : ''}`}
                fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {showYears && (
              <div className="absolute top-full mt-2 bg-black/95 backdrop-blur-xl 
                             rounded-xl shadow-2xl border border-white/10 
                             min-w-[200px] max-h-[400px] overflow-y-auto
                             scrollbar-thin scrollbar-thumb-red-600 scrollbar-track-zinc-800">
                <div className="grid grid-cols-2 gap-1 p-2">
                  {isLoadingYears ? (
                    <div className="col-span-2 text-center py-4 text-gray-400">Loading...</div>
                  ) : (
                    years.map((year) => (
                      <button
                        key={year.year}
                        onClick={() => handleYearClick(year.year)}
                        className="text-left px-4 py-2.5 text-gray-300 hover:text-white 
                                 hover:bg-red-600/20 rounded-lg transition-all duration-200
                                 text-sm font-medium"
                      >
                        {year.year}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Search */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Search Button */}
          <button
            onClick={handleSearchClick}
            className="text-white hover:text-gray-300 transition-colors">
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="lg:hidden text-white hover:text-gray-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d={showMobileMenu ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className="lg:hidden bg-black/98 backdrop-blur-xl border-t border-white/10">
          <div className="px-4 py-6 space-y-4">
            <Link href="/"
              onClick={() => setShowMobileMenu(false)}
              className="block text-white hover:text-red-500 transition-colors py-2 text-base font-medium">
              Home
            </Link>

            {/* Mobile Series List */}
            <div className="pt-4 border-t border-white/10">
              <p className="text-gray-400 text-sm font-bold mb-3">SERIES</p>
              <div className="grid grid-cols-2 gap-2">
                {isLoadingSeries ? (
                  <div className="col-span-2 text-center py-2 text-gray-400">Loading...</div>
                ) : (
                  seriesCategories.map((cat) => (
                    <button
                      key={cat.slug}
                      onClick={() => {
                        handleSeriesClick(cat.slug);
                        setShowMobileMenu(false);
                      }}
                      className="text-left px-3 py-2 text-gray-300 hover:text-white 
                               hover:bg-red-600/20 rounded-lg transition-all text-sm"
                    >
                      {cat.name}
                    </button>
                  ))
                )}
              </div>
            </div>

            <Link href="/my-list"
              onClick={() => setShowMobileMenu(false)}
              className="block text-gray-300 hover:text-white transition-colors py-2 text-base font-medium">
              My List
            </Link>

            {/* Mobile Genre List */}
            <div className="pt-4 border-t border-white/10">
              <p className="text-gray-400 text-sm font-bold mb-3">GENRES</p>
              <div className="grid grid-cols-2 gap-2">
                {isLoadingGenres ? (
                  <div className="col-span-2 text-center py-2 text-gray-400">Loading...</div>
                ) : (
                  genres.map((genre) => (
                    <button
                      key={genre.slug}
                      onClick={() => {
                        handleGenreClick(genre.slug);
                        setShowMobileMenu(false);
                      }}
                      className="text-left px-3 py-2 text-gray-300 hover:text-white 
                               hover:bg-red-600/20 rounded-lg transition-all text-sm"
                    >
                      {genre.name}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Mobile Years List */}
            <div className="pt-4 border-t border-white/10">
              <p className="text-gray-400 text-sm font-bold mb-3">YEARS</p>
              <div className="grid grid-cols-3 gap-2">
                {isLoadingYears ? (
                  <div className="col-span-3 text-center py-2 text-gray-400">Loading...</div>
                ) : (
                  years.map((year) => (
                    <button
                      key={year.year}
                      onClick={() => {
                        handleYearClick(year.year);
                        setShowMobileMenu(false);
                      }}
                      className="text-left px-3 py-2 text-gray-300 hover:text-white 
                               hover:bg-red-600/20 rounded-lg transition-all text-sm"
                    >
                      {year.year}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}