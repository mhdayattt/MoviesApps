'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { FilmDetail } from '@/types';

const LoadingSkeleton = () => (
  <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-20 h-20 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-white font-semibold text-lg">Loading movie details...</p>
      <div className="flex gap-2">
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  </div>
);

const ErrorDisplay = ({ message, details }: { message: string; details?: string }) => (
  <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black flex items-center justify-center p-6">
    <div className="text-center space-y-6 max-w-md">
      <div className="w-24 h-24 mx-auto bg-red-600/10 rounded-2xl flex items-center justify-center ring-4 ring-red-600/20">
        <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 className="text-3xl font-bold text-white">Error Loading Movie</h2>
      <p className="text-gray-400 text-lg">{message}</p>
      {details && (
        <details className="text-left mt-4">
          <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-400 transition-colors">Technical Details</summary>
          <pre className="text-xs text-gray-600 mt-2 p-4 bg-black/60 rounded-lg overflow-auto border border-white/5">{details}</pre>
        </details>
      )}
      <Link
        href="/"
        className="inline-block mt-6 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-4 rounded-xl font-bold transition-all transform hover:scale-105 shadow-lg shadow-red-600/30"
      >
        ← Back to Home
      </Link>
    </div>
  </div>
);

function MovieDetailContent() {
  const searchParams = useSearchParams();
  const targetUrl = searchParams?.get('url');
  const router = useRouter();

  const [film, setFilm] = useState<FilmDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string>('');
  const [isBookmarked, setIsBookmarked] = useState(false);


  // Check if movie is already bookmarked on mount
  useEffect(() => {
    if (!targetUrl) return;

    const myList = JSON.parse(localStorage.getItem('myList') || '[]');
    const isInList = myList.some((item: any) => item.url === targetUrl);
    setIsBookmarked(isInList);
  }, [targetUrl]);

  // Toggle bookmark function
  const toggleBookmark = () => {
    if (!film || !targetUrl) return;

    const myList = JSON.parse(localStorage.getItem('myList') || '[]');
    const isInList = myList.some((item: any) => item.url === targetUrl);

    if (isInList) {
      // Remove from list
      const updatedList = myList.filter((item: any) => item.url !== targetUrl);
      localStorage.setItem('myList', JSON.stringify(updatedList));
      setIsBookmarked(false);
    } else {
      // Add to list
      const movieData = {
        url: targetUrl,
        title: film.title_clean,
        poster: film.poster_url_detail,
        rating: film.rating_detail,
        year: film.release_date,
        quality: film.quality,
        addedAt: new Date().toISOString()
      };
      myList.push(movieData);
      localStorage.setItem('myList', JSON.stringify(myList));
      setIsBookmarked(true);
    }
  };

  useEffect(() => {
    if (!targetUrl) {
      setError('Movie URL not found in query parameters');
      setLoading(false);
      return;
    }

    const loadFilm = async () => {
      try {
        setLoading(true);
        setError(null);

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        const fullUrl = `${apiUrl}/api/film/detail?url=${encodeURIComponent(targetUrl)}`;

        console.log('🎬 Fetching movie details...');
        console.log('📍 Target URL:', targetUrl);
        console.log('🔗 API Request:', fullUrl);

        const response = await fetch(fullUrl);

        console.log('📡 Response Status:', response.status);
        console.log('📋 Response Headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ API Error Response:', errorText);
          throw new Error(`HTTP ${response.status}: ${errorText || 'Failed to load movie data'}`);
        }

        const result = await response.json();
        console.log('✅ API Response:', result);

        if (!result.success) {
          throw new Error(result.error || 'API returned success: false');
        }

        if (!result.data) {
          throw new Error('No data returned from API');
        }

        const filmData = result.data;

        if (!filmData.title_clean && !filmData.TitleClean) {
          console.warn('⚠️ Warning: Film data missing title');
        }

        console.log('🎥 Film Data:', filmData);
        setFilm(filmData);

      } catch (err) {
        console.error('💥 Error loading film:', err);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        setError(errorMessage);
        setErrorDetails(JSON.stringify({
          url: targetUrl,
          error: errorMessage,
          timestamp: new Date().toISOString()
        }, null, 2));
      } finally {
        setLoading(false);
      }
    };

    loadFilm();
  }, [targetUrl]);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorDisplay message={error} details={errorDetails} />;
  if (!film) return <ErrorDisplay message="Movie data not found" />;

  // Parse data dengan fallback
  const genres = (film.genres_detail || '')
    .split(',')
    .map(g => g.trim())
    .filter(Boolean);

  const actors = (film.actors || '')
    .split(',')
    .map(a => a.trim())
    .filter(Boolean);

  const countries = (film.countries || '')
    .split(',')
    .map(c => c.trim())
    .filter(Boolean);

  const posterUrl = film.poster_url_detail || '/placeholder-movie.jpg';
  const title = film.title_clean || 'Unknown Title';
  const rating = film.rating_detail || 'N/A';



  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black text-white">

      {/* Enhanced Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-2xl border-b border-white/5 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-4 py-2 text-white hover:text-red-500 transition-all hover:bg-white/5 rounded-lg group"
            >
              <svg className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>
            <button
              onClick={toggleBookmark}
              className={`p-3 rounded-xl transition-all transform hover:scale-110 ${isBookmarked
                ? 'bg-gradient-to-br from-red-600 to-red-700 text-white shadow-lg shadow-red-600/50'
                : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'
                }`}
              aria-label="Bookmark"
              title={isBookmarked ? 'Remove from My List' : 'Add to My List'}
            >
              <svg className="w-6 h-6" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Enhanced Hero Section */}
      <section className="relative pt-24 pb-16 md:pt-32 md:pb-20">
        {/* Enhanced Background with better overlay */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/70 to-black z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-transparent to-black z-10" />
          <img
            src={posterUrl}
            alt={title}
            className="w-full h-full object-cover opacity-30 blur-md scale-110"
            onError={(e) => {
              e.currentTarget.src = '/placeholder-movie.jpg';
            }}
          />
        </div>

        {/* Enhanced Content */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

            {/* Enhanced Poster with effects */}
            <div className="lg:col-span-4 xl:col-span-3">
              <div className="relative group mx-auto max-w-sm lg:max-w-none">
                <div className="absolute -inset-1 bg-gradient-to-r from-red-600 to-red-900 rounded-3xl blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <img
                    src={posterUrl}
                    alt={title}
                    className="w-full rounded-2xl shadow-2xl border border-white/10 transition-all duration-500 group-hover:scale-[1.02] relative z-10"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-movie.jpg';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20 flex items-end justify-center pb-6">
                    <span className="text-white font-bold text-lg">View Poster</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Info Section */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-8">

              {/* Enhanced Title */}
              <div className="space-y-3">
                <h1 className="text-4xl md:text-5xl lg:text-7xl font-black text-white leading-tight tracking-tight bg-clip-text">
                  {title.split('(')[0].trim()}
                </h1>
                {title.includes('(') && (
                  <p className="text-xl md:text-2xl text-gray-400 font-light italic">
                    {title.match(/\(([^)]+)\)/)?.[1]}
                  </p>
                )}
              </div>

              {/* Enhanced Meta Info with better styling */}
              <div className="flex flex-wrap items-center gap-3">
                {film.quality && (
                  <span className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-red-600/30">
                    {film.quality}
                  </span>
                )}
                {film.release_date && (
                  <span className="px-4 py-2 bg-white/10 backdrop-blur-sm text-gray-200 rounded-xl font-semibold text-sm border border-white/10">
                    📅 {film.release_date}
                  </span>
                )}
                {film.duration && (
                  <span className="px-4 py-2 bg-white/10 backdrop-blur-sm text-gray-200 rounded-xl font-semibold text-sm flex items-center gap-2 border border-white/10">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {film.duration}
                  </span>
                )}
                {film.resolution && (
                  <span className="px-4 py-2 bg-white/10 backdrop-blur-sm text-gray-200 rounded-xl font-semibold text-sm border border-white/10">
                    🎬 {film.resolution}
                  </span>
                )}
              </div>

              {/* Enhanced Rating */}
              {rating && rating !== 'N/A' && (
                <div className="flex items-center gap-8 p-6 bg-gradient-to-r from-yellow-600/10 to-transparent rounded-2xl border border-yellow-600/20">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <svg className="w-12 h-12 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <div className="absolute inset-0 bg-yellow-400 blur-xl opacity-50" />
                    </div>
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black text-white">{rating}</span>
                        <span className="text-xl text-gray-400 font-medium">/10</span>
                      </div>
                      {film.votes && (
                        <p className="text-sm text-gray-500 mt-1">{film.votes} votes</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Enhanced Genres */}
              {genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {genres.map((genre, i) => (
                    <span
                      key={i}
                      className="px-5 py-2.5 bg-white/5 backdrop-blur-sm rounded-xl text-sm font-semibold
                                                     border border-white/10 hover:border-red-500/50 hover:bg-red-600/10 
                                                     transition-all cursor-pointer hover:scale-105"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              {/* Enhanced Synopsis */}
              <div className="space-y-4 p-6 bg-zinc-900/50 backdrop-blur-sm rounded-2xl border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-6 bg-gradient-to-b from-red-600 to-red-900 rounded-full" />
                  <h3 className="text-2xl font-bold text-white">Synopsis</h3>
                </div>
                <p className="text-gray-300 leading-relaxed text-base">
                  {film.synopsis_full || 'No synopsis available.'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-12">
                {/* Watch Button */}
                {/* Logic Button Watch Now */}
                {film.type === 'series' ? (
                  film.episodes && film.episodes.length > 0 ? (
                    <Link
                      href={`/watch?url=${encodeURIComponent(film.episodes[0].url)}`}
                      className="relative group flex items-center justify-center gap-3 px-10 py-6 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-extrabold rounded-2xl transition-all transform hover:scale-105 shadow-2xl shadow-red-600/50 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                      <svg className="w-7 h-7 relative z-10" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                      </svg>
                      <span className="relative z-10 text-lg">Watch Series</span>
                    </Link>
                  ) : (
                    <button
                      disabled
                      className="relative group flex items-center justify-center gap-3 px-10 py-6 bg-zinc-800 text-gray-400 font-extrabold rounded-2xl cursor-not-allowed border border-white/10"
                    >
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                      <span className="text-lg">No Episodes Available</span>
                    </button>
                  )
                ) : (
                  (film.player_hydrax || film.player_p2p || film.player_turbovip || film.player_cast) && (
                    <Link
                      href={`/watch?url=${encodeURIComponent(targetUrl || '')}`}
                      className="relative group flex items-center justify-center gap-3 px-10 py-6 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-extrabold rounded-2xl transition-all transform hover:scale-105 shadow-2xl shadow-red-600/50 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                      <svg className="w-7 h-7 relative z-10" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                      </svg>
                      <span className="relative z-10 text-lg">Watch Movie</span>
                    </Link>
                  )
                )}

                {/* Download Button - Always show if download_url exists */}
                {film.download_url && (
                  <a
                    href={film.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative group flex items-center justify-center gap-3 px-10 py-6 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white font-extrabold rounded-2xl transition-all transform hover:scale-105 shadow-2xl shadow-green-600/50 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    <svg className="w-7 h-7 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span className="relative z-10 text-lg">Download</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Details Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Cast & Movie Information */}
          <div className="lg:col-span-2 space-y-8">

            {/* Enhanced Cast */}
            {actors.length > 0 && (
              <div className="bg-zinc-900/60 backdrop-blur-sm rounded-3xl p-8 border border-white/10 shadow-xl">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-1.5 h-10 bg-gradient-to-b from-red-600 to-red-900 rounded-full" />
                  <h2 className="text-3xl font-bold text-white">Cast</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {actors.slice(0, 8).map((actor, idx) => (
                    <div
                      key={idx}
                      className="group flex flex-col items-center gap-3 p-4 rounded-2xl bg-black/40 
                                                     border border-white/10 hover:border-red-500/50 hover:bg-red-600/10 
                                                     transition-all cursor-pointer hover:scale-105"
                    >
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-600 via-red-700 to-red-900 
                                                          flex items-center justify-center text-white font-black text-2xl 
                                                          shadow-lg ring-4 ring-red-600/20 group-hover:ring-red-600/50 transition-all">
                        {actor.charAt(0).toUpperCase()}
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold text-white group-hover:text-red-400 transition-colors">{actor}</div>
                        <div className="text-xs text-gray-500 mt-1">Actor</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Enhanced Movie Information */}
            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-3xl p-8 border border-white/10 shadow-xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-1.5 h-10 bg-gradient-to-b from-red-600 to-red-900 rounded-full" />
                <h2 className="text-3xl font-bold text-white">Movie Information</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <InfoItem label="Director" value={film.director} icon="🎬" />
                <InfoItem label="Countries" value={countries.join(', ') || undefined} icon="🌍" />
                <InfoItem label="Quality" value={film.quality} icon="✨" />
                <InfoItem label="Resolution" value={film.resolution} icon="📺" />
                <InfoItem label="Subtitle" value={film.subtitle} icon="💬" />
                <InfoItem label="Release Date" value={film.release_date} icon="📅" />
              </div>
            </div>
          </div>

          {/* Enhanced Sidebar */}
          <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">

            {/* Enhanced Quick Info */}
            <div className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/60 backdrop-blur-sm rounded-3xl p-8 border border-white/10 shadow-xl">
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="text-2xl">⚡</span>
                Quick Info
              </h3>
              <div className="space-y-5">
                <QuickInfoRow label="Director" value={film.director} />
                <QuickInfoRow label="Duration" value={film.duration} />
                <QuickInfoRow label="Rating" value={rating !== 'N/A' ? `${rating}/10 ⭐` : undefined} />
                <QuickInfoRow label="Votes" value={film.votes} />
                <QuickInfoRow label="Updated" value={film.updated_date} />
              </div>
            </div>

            {/* Enhanced Subtitle Info */}
            {film.subtitle && (
              <div className="bg-gradient-to-br from-blue-900/30 to-blue-900/10 backdrop-blur-sm rounded-3xl p-6 border-2 border-blue-600/30 shadow-xl shadow-blue-600/10">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-blue-600/20 rounded-xl">
                    <svg className="w-7 h-7 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-white text-lg mb-2">Subtitle Available</h4>
                    <p className="text-sm text-blue-300 font-medium">{film.subtitle}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>



      {/* Custom Scrollbar Styles */}
      <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: linear-gradient(180deg, #dc2626, #991b1b);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: linear-gradient(180deg, #ef4444, #dc2626);
                }
            `}</style>
    </div>
  );
}

function InfoItem({ label, value, icon }: { label: string; value?: string; icon?: string }) {
  if (!value || value.trim() === '') return null;
  return (
    <div className="group flex flex-col p-5 rounded-2xl bg-black/40 border border-white/10 hover:border-red-500/50 hover:bg-red-600/5 transition-all cursor-pointer">
      <div className="flex items-center gap-2 mb-2">
        {icon && <span className="text-lg">{icon}</span>}
        <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <span className="text-base font-bold text-white group-hover:text-red-400 transition-colors">{value}</span>
    </div>
  );
}

function QuickInfoRow({ label, value }: { label: string; value?: string }) {
  if (!value || value.trim() === '') return null;
  return (
    <div className="flex items-center justify-between py-4 border-b border-white/10 last:border-0 group hover:bg-white/5 -mx-2 px-2 rounded-xl transition-all">
      <span className="text-sm font-semibold text-gray-400 group-hover:text-gray-300 transition-colors">{label}</span>
      <span className="text-sm font-bold text-white group-hover:text-red-400 transition-colors">{value}</span>
    </div>
  );
}

export default function MovieDetailPage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <MovieDetailContent />
    </Suspense>
  );
}
