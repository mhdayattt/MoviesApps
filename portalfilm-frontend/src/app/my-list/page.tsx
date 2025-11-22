'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface BookmarkedMovie {
    url: string;
    title: string;
    poster: string;
    rating: string;
    year: string;
    quality: string;
    addedAt: string;
}

export default function MyListPage() {
    const [myList, setMyList] = useState<BookmarkedMovie[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Load my list from localStorage
        const savedList = localStorage.getItem('myList');
        if (savedList) {
            try {
                const parsed = JSON.parse(savedList);
                setMyList(parsed);
            } catch (error) {
                console.error('Error parsing my list:', error);
                setMyList([]);
            }
        }
        setLoading(false);
    }, []);

    const removeFromList = (url: string) => {
        const updatedList = myList.filter(movie => movie.url !== url);
        setMyList(updatedList);
        localStorage.setItem('myList', JSON.stringify(updatedList));
    };

    const handleMovieClick = (url: string) => {
        router.push(`/movie?url=${encodeURIComponent(url)}`);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-20 h-20 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-white font-semibold text-lg">Loading your list...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black pt-24 pb-16 px-4 md:px-8 lg:px-12">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-12">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 group"
                >
                    <svg className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Home
                </Link>

                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                            My List
                        </h1>
                        <p className="text-gray-400 text-lg">
                            {myList.length} {myList.length === 1 ? 'movie' : 'movies'} saved
                        </p>
                    </div>

                    {myList.length > 0 && (
                        <button
                            onClick={() => {
                                if (confirm('Are you sure you want to clear your entire list?')) {
                                    setMyList([]);
                                    localStorage.setItem('myList', JSON.stringify([]));
                                }
                            }}
                            className="px-6 py-3 bg-red-600/10 hover:bg-red-600/20 border border-red-600/50 text-red-500 rounded-xl transition-all hover:scale-105"
                        >
                            Clear All
                        </button>
                    )}
                </div>
            </div>

            {/* Movie Grid */}
            {myList.length === 0 ? (
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-32 h-32 mb-6 rounded-full bg-gradient-to-br from-red-600/20 to-red-900/20 flex items-center justify-center border border-red-600/30">
                            <svg className="w-16 h-16 text-red-600/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-3">Your list is empty</h2>
                        <p className="text-gray-400 mb-8 max-w-md">
                            Start adding movies to your list by clicking the bookmark icon on any movie page
                        </p>
                        <Link
                            href="/"
                            className="px-8 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold rounded-xl transition-all transform hover:scale-105 shadow-lg shadow-red-600/30"
                        >
                            Browse Movies
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                        {myList.map((movie) => (
                            <div
                                key={movie.url}
                                className="group relative bg-zinc-900/50 rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition-all transform hover:scale-105 hover:shadow-2xl hover:shadow-red-600/20"
                            >
                                {/* Poster */}
                                <div
                                    className="relative aspect-[2/3] cursor-pointer"
                                    onClick={() => handleMovieClick(movie.url)}
                                >
                                    <img
                                        src={movie.poster}
                                        alt={movie.title}
                                        className="w-full h-full object-cover"
                                    />

                                    {/* Quality Badge */}
                                    {movie.quality && (
                                        <div className="absolute top-3 left-3 px-2 py-1 bg-red-600 text-white text-xs font-bold rounded">
                                            {movie.quality}
                                        </div>
                                    )}

                                    {/* Hover Overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
                                        <button className="px-6 py-2 bg-white/90 text-black font-semibold rounded-lg hover:bg-white transition-colors">
                                            View Details
                                        </button>
                                    </div>
                                </div>

                                {/* Movie Info */}
                                <div className="p-4">
                                    <h3
                                        className="font-bold text-white mb-2 line-clamp-2 cursor-pointer hover:text-red-500 transition-colors"
                                        onClick={() => handleMovieClick(movie.url)}
                                    >
                                        {movie.title}
                                    </h3>

                                    <div className="flex items-center justify-between text-sm mb-3">
                                        <span className="text-gray-400">{movie.year}</span>
                                        <div className="flex items-center gap-1 text-yellow-500">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                            <span className="font-semibold">{movie.rating}</span>
                                        </div>
                                    </div>

                                    {/* Remove Button */}
                                    <button
                                        onClick={() => removeFromList(movie.url)}
                                        className="w-full px-4 py-2 bg-red-600/10 hover:bg-red-600/20 border border-red-600/50 text-red-500 rounded-lg transition-all text-sm font-semibold"
                                    >
                                        Remove from List
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
