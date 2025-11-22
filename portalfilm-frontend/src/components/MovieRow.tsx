'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import MovieCard from '@/components/MovieCard';
import { Film } from '@/types';

export default function MovieRow({ title, films, totalFilms }: { title: string; films: Film[]; totalFilms?: number }) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;

    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setShowLeftArrow(scrollLeft > 0);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;

    const scrollAmount = scrollContainerRef.current.clientWidth * 0.8;
    const newScrollLeft = direction === 'left'
      ? scrollContainerRef.current.scrollLeft - scrollAmount
      : scrollContainerRef.current.scrollLeft + scrollAmount;

    scrollContainerRef.current.scrollTo({
      left: newScrollLeft,
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    handleScroll();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, []);

  if (!films.length) return null;

  return (
    <section className="group/row relative">
      <div className="flex items-center justify-between mb-4 md:mb-6 px-4 md:px-0">
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-white 
                       group-hover/row:text-red-500 transition-colors duration-300 
                       flex items-center gap-3">
          {title}
        </h2>

        <Link
          href={`/category/${encodeURIComponent(title)}`}
          className="text-xs md:text-sm text-gray-400 hover:text-white 
                     transition-colors duration-300 font-medium">
          See All ({totalFilms || films.length})
        </Link>
      </div>

      {/* Slider Container */}
      <div className="relative group/slider">
        {/* Left Arrow */}
        {showLeftArrow && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 md:left-2 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 md:w-12 md:h-12 bg-black/70 hover:bg-black/90
                     backdrop-blur-sm rounded-full flex items-center justify-center
                     text-white transition-all duration-300 border border-white/20
                     opacity-0 group-hover/slider:opacity-100 shadow-xl"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {/* Right Arrow */}
        {showRightArrow && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 md:right-2 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 md:w-12 md:h-12 bg-black/70 hover:bg-black/90
                     backdrop-blur-sm rounded-full flex items-center justify-center
                     text-white transition-all duration-300 border border-white/20
                     opacity-0 group-hover/slider:opacity-100 shadow-xl"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {/* Movies Container - Hidden Scrollbar */}
        <div
          ref={scrollContainerRef}
          className="flex gap-3 md:gap-4 overflow-x-auto pb-6 scroll-smooth 
                     -mx-4 px-4 md:mx-0 md:px-0
                     [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {films.map((film, index) => (
            <MovieCard key={film.url} data={film} index={index} priority={index < 6} />
          ))}
        </div>
      </div>
    </section>
  );
}