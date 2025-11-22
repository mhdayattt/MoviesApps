'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Film, FilmDetail } from '@/types';

export default function HeroCarousel({ films }: { films: Film[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [extendedFilmDetails, setExtendedFilmDetails] = useState<FilmDetail | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const currentFilm = films[currentIndex];

  // Fetch extended details when slide changes
  useEffect(() => {
    if (!currentFilm) return;

    const fetchDetails = async () => {
      setLoadingDetails(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        const response = await fetch(`${apiUrl}/api/film/detail?url=${encodeURIComponent(currentFilm.url)}`);
        const result = await response.json();
        if (result.success && result.data) {
          setExtendedFilmDetails(result.data);
        }
      } catch (error) {
        console.error('Error fetching film details:', error);
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchDetails();

    // Check bookmark status
    const myList = JSON.parse(localStorage.getItem('myList') || '[]');
    const isInList = myList.some((item: any) => item.url === currentFilm.url);
    setIsBookmarked(isInList);

  }, [currentIndex, currentFilm]);

  useEffect(() => {
    if (!isAutoPlaying || films.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % films.length);
    }, 8000); // Increased duration for better readability

    return () => clearInterval(interval);
  }, [isAutoPlaying, films.length]);

  const toggleBookmark = () => {
    if (!currentFilm) return;

    const myList = JSON.parse(localStorage.getItem('myList') || '[]');
    const isInList = myList.some((item: any) => item.url === currentFilm.url);

    if (isInList) {
      const updatedList = myList.filter((item: any) => item.url !== currentFilm.url);
      localStorage.setItem('myList', JSON.stringify(updatedList));
      setIsBookmarked(false);
    } else {
      const movieData = {
        url: currentFilm.url,
        title: currentFilm.title,
        poster: currentFilm.poster_url,
        rating: currentFilm.rating,
        year: currentFilm.year,
        quality: extendedFilmDetails?.quality || '',
        addedAt: new Date().toISOString()
      };
      myList.push(movieData);
      localStorage.setItem('myList', JSON.stringify(myList));
      setIsBookmarked(true);
    }
  };

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + films.length) % films.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % films.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  if (!films.length) return null;

  return (
    <section className="relative h-[60vh] md:h-[80vh] lg:h-[95vh] w-full overflow-hidden group">
      {/* Background Images */}
      <div className="absolute inset-0">
        {films.map((film, index) => (
          <div
            key={film.url}
            className={`absolute inset-0 transition-opacity duration-1000 ${index === currentIndex ? 'opacity-100' : 'opacity-0'
              }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/50 to-transparent z-10" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-10" />
            <img
              src={film.poster_url}
              className="w-full h-full object-cover object-top scale-105 blur-[2px] brightness-[0.6]"
              alt={film.title}
            />
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-30
                   w-12 h-12 md:w-14 md:h-14 bg-black/30 hover:bg-black/60
                   backdrop-blur-sm rounded-full flex items-center justify-center
                   text-white transition-all duration-300 border border-white/10
                   opacity-0 group-hover:opacity-100 hover:scale-110"
      >
        <svg className="w-6 h-6 md:w-7 md:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        onClick={goToNext}
        className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-30
                   w-12 h-12 md:w-14 md:h-14 bg-black/30 hover:bg-black/60
                   backdrop-blur-sm rounded-full flex items-center justify-center
                   text-white transition-all duration-300 border border-white/10
                   opacity-0 group-hover:opacity-100 hover:scale-110"
      >
        <svg className="w-6 h-6 md:w-7 md:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Content */}
      <div className="absolute bottom-[15%] md:bottom-[20%] left-4 md:left-8 lg:left-16 
                     max-w-xl lg:max-w-4xl space-y-4 md:space-y-6 z-20">
        <div className="space-y-3 md:space-y-4 animate-in slide-in-from-bottom-10 fade-in duration-700">
          <div className="flex items-center gap-3">
            <span className="inline-block bg-red-600 text-white px-1 py-0.5 text-[10px] font-bold tracking-widest">
              N
            </span>
            <span className="text-gray-300 text-sm font-bold tracking-[0.2em] uppercase">
              LK21CLONE
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-tight 
                         drop-shadow-2xl line-clamp-2">
            {currentFilm.title}
          </h1>
        </div>

        <div className="flex items-center gap-3 md:gap-5 text-gray-200 font-medium flex-wrap text-sm md:text-base
                        animate-in slide-in-from-bottom-12 fade-in duration-700 delay-100">
          {currentFilm.rating && (
            <span className="text-green-400 font-bold flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              {currentFilm.rating}
            </span>
          )}
          {currentFilm.year && <span>{currentFilm.year}</span>}
          {currentFilm.duration && (
            <span className="border border-gray-500 px-2 py-0.5 rounded text-xs text-gray-300">
              {currentFilm.duration}
            </span>
          )}
          {extendedFilmDetails?.quality && (
            <span className="bg-gray-800 text-white px-2 py-0.5 rounded text-xs font-bold border border-gray-600">
              {extendedFilmDetails.quality}
            </span>
          )}
        </div>

        <div className="space-y-2 animate-in slide-in-from-bottom-14 fade-in duration-700 delay-200">
          <p className="text-gray-100 line-clamp-3 text-base md:text-lg lg:text-xl max-w-2xl font-medium drop-shadow-md">
            {extendedFilmDetails?.synopsis_full || 'Saksikan keseruan film terbaru ini. Kualitas HD dengan subtitle Indonesia.'}
          </p>
          {extendedFilmDetails?.genres_detail && (
            <p className="text-gray-400 text-sm md:text-base font-medium">
              <span className="text-gray-500">Genres:</span> {extendedFilmDetails.genres_detail}
            </p>
          )}
        </div>

        <div className="flex gap-3 md:gap-4 pt-4 animate-in slide-in-from-bottom-16 fade-in duration-700 delay-300">
          <Link
            href={`/movie?url=${encodeURIComponent(currentFilm.url)}`}
            className="px-6 md:px-8 py-2.5 md:py-3 bg-white text-black font-bold text-base md:text-lg
                     rounded hover:bg-gray-200 transition-all duration-300 
                     flex items-center gap-2 shadow-lg hover:scale-105"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
            </svg>
            Play
          </Link>

          <button
            onClick={toggleBookmark}
            className="px-6 md:px-8 py-2.5 md:py-3 bg-gray-500/70 backdrop-blur-md text-white 
                     font-bold text-base md:text-lg rounded hover:bg-gray-500/90 
                     transition-all duration-300 flex items-center gap-2 
                     hover:scale-105"
          >
            {isBookmarked ? (
              <>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                My List
              </>
            ) : (
              <>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                My List
              </>
            )}
          </button>
        </div>
      </div>

      {/* Indicators */}
      <div className="absolute bottom-8 right-8 z-30 flex gap-2">
        {films.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`transition-all duration-300 ${index === currentIndex
              ? 'w-8 h-1 bg-white'
              : 'w-4 h-1 bg-gray-500 hover:bg-gray-400'
              }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
}