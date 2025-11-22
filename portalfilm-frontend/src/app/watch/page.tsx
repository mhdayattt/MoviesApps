'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { FilmDetail } from '@/types';

const LoadingSkeleton = () => (
    <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-white font-semibold">Loading player...</p>
        </div>
    </div>
);

const ErrorDisplay = ({ message }: { message: string }) => (
    <div className="min-h-screen bg-black flex items-center justify-center p-6">
        <div className="text-center space-y-6 max-w-md">
            <h2 className="text-2xl font-bold text-white">Error Loading Player</h2>
            <p className="text-gray-400">{message}</p>
            <Link
                href="/"
                className="inline-block bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold transition-colors"
            >
                Back to Home
            </Link>
        </div>
    </div>
);

function WatchContent() {
    const searchParams = useSearchParams();
    const targetUrl = searchParams?.get('url');
    const router = useRouter();

    const [film, setFilm] = useState<FilmDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedPlayer, setSelectedPlayer] = useState<'p2p' | 'turbovip' | 'cast' | 'hydrax' | null>(null);

    useEffect(() => {
        if (!targetUrl) {
            setError('Movie URL not found');
            setLoading(false);
            return;
        }

        const loadFilm = async () => {
            try {
                setLoading(true);
                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
                const fullUrl = `${apiUrl}/api/film/detail?url=${encodeURIComponent(targetUrl)}`;

                const response = await fetch(fullUrl);
                if (!response.ok) throw new Error('Failed to load movie data');

                const result = await response.json();
                if (!result.success || !result.data) throw new Error(result.error || 'Failed to load movie data');

                setFilm(result.data);

                // Auto-select Hydrax as default
                const filmData = result.data;
                if (!selectedPlayer) {
                    if (filmData.player_hydrax) {
                        setSelectedPlayer('hydrax');
                    }
                    // If Hydrax is missing, we don't auto-select others as they open in new tab
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Unknown error');
            } finally {
                setLoading(false);
            }
        };

        loadFilm();
    }, [targetUrl]);

    if (loading) return <LoadingSkeleton />;
    if (error) return <ErrorDisplay message={error} />;
    if (!film) return <ErrorDisplay message="Movie not found" />;

    // Hydrax URL for proxying
    const hydraxUrl = film.player_hydrax;
    const proxyUrl = (selectedPlayer === 'hydrax' && hydraxUrl)
        ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/proxy?url=${encodeURIComponent(hydraxUrl)}`
        : '';

    const openPlayer = (url: string) => {
        window.open(url, '_blank');
    };

    return (
        <div className="min-h-screen bg-black text-white flex flex-col">
            {/* Navbar / Header */}
            <div className="p-4 flex items-center justify-between bg-zinc-900/50 backdrop-blur-sm border-b border-white/10">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    <span>Back to Details</span>
                </button>
                <h1 className="text-lg font-bold truncate max-w-md">{film.title_clean}</h1>
                <div className="w-24" /> {/* Spacer for centering */}
            </div>

            {/* Player Container */}
            <div className="flex-1 flex flex-col items-center justify-center bg-black p-4 md:p-8 gap-6">
                <div className="w-full max-w-6xl aspect-video bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative">
                    {selectedPlayer === 'hydrax' && proxyUrl ? (
                        <iframe
                            key="hydrax-player"
                            src={proxyUrl}
                            className="w-full h-full"
                            allowFullScreen
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-pointer-lock"
                            title={`Playing ${film.title_clean}`}
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center flex-col gap-4 text-center p-6">
                            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold">Select a Player</h3>
                            <p className="text-gray-400">
                                {film.player_hydrax
                                    ? "Select Hydrax to watch here, or choose other servers to open in a new tab."
                                    : "Hydrax unavailable. Please choose another server to watch in a new tab."}
                            </p>
                        </div>
                    )}
                </div>

                {/* Player Selection */}
                <div className="w-full max-w-6xl">
                    <h3 className="text-white/70 text-sm font-semibold mb-3 uppercase tracking-wider">Pilih Server Player</h3>
                    <div className="flex flex-wrap gap-3">
                        {/* Hydrax (Embedded) */}
                        {film.player_hydrax && (
                            <button
                                onClick={() => setSelectedPlayer('hydrax')}
                                className={`px-4 py-2 rounded font-medium text-sm transition-colors flex items-center gap-2 ${selectedPlayer === 'hydrax'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10'
                                    }`}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Hydrax (Default)
                            </button>
                        )}

                        {/* External Players */}
                        {film.player_p2p && (
                            <button
                                onClick={() => openPlayer(film.player_p2p!)}
                                className="px-4 py-2 rounded font-medium text-sm transition-colors flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                P2P (New Tab)
                            </button>
                        )}

                        {film.player_turbovip && (
                            <button
                                onClick={() => openPlayer(film.player_turbovip!)}
                                className="px-4 py-2 rounded font-medium text-sm transition-colors flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                TurboVIP (New Tab)
                            </button>
                        )}

                        {film.player_cast && (
                            <button
                                onClick={() => openPlayer(film.player_cast!)}
                                className="px-4 py-2 rounded font-medium text-sm transition-colors flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                Cast (New Tab)
                            </button>
                        )}
                    </div>
                </div>

                {/* Episodes List (For Series) */}
                {film.episodes && film.episodes.length > 0 && (
                    <div className="w-full max-w-6xl mt-6">
                        <h3 className="text-white/70 text-sm font-semibold mb-3 uppercase tracking-wider">Episodes</h3>
                        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-2">
                            {film.episodes.map((ep: any, index: number) => (
                                <Link
                                    key={index}
                                    href={`/watch?url=${encodeURIComponent(ep.url)}`}
                                    className={`px-3 py-2 rounded text-center font-medium text-sm transition-colors ${targetUrl === ep.url
                                        ? 'bg-red-600 text-white'
                                        : 'bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10'
                                        }`}
                                >
                                    {ep.title}
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Download Button */}
                {film.download_url && (
                    <div className="w-full max-w-6xl mt-6 flex justify-center">
                        <a
                            href={film.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-8 py-3 rounded-full bg-green-600 hover:bg-green-700 text-white font-bold text-lg transition-colors flex items-center gap-3 shadow-lg hover:shadow-green-600/20"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            <span>Download</span>
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function WatchPage() {
    return (
        <Suspense fallback={<LoadingSkeleton />}>
            <WatchContent />
        </Suspense>
    );
}
