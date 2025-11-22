'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { notFound } from 'next/navigation';
import MovieCard from '@/components/MovieCard';
import { Film } from '@/types';
import Navbar from '@/components/Navbar';

// Skeleton Loader Component
function MovieCardSkeleton() {
    return (
        <div className="w-full aspect-[2/3] bg-zinc-800 rounded-2xl animate-pulse" />
    );
}

export default function CategoryPage() {
    const params = useParams();
    const categoryTitle = decodeURIComponent(params.categoryTitle as string);

    const [films, setFilms] = useState<Film[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalFilms, setTotalFilms] = useState(0);

    useEffect(() => {
        async function fetchFilms() {
            try {
                setLoading(true);
                const res = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/category/${encodeURIComponent(categoryTitle)}?page=${currentPage}`
                );

                if (!res.ok) {
                    throw new Error(`Failed to fetch: ${res.status}`);
                }

                const result = await res.json();
                setFilms(result.data || []);
                setTotalPages(result.totalPages || 1);
                setTotalFilms(result.totalFilms || 0);
            } catch (e) {
                console.error('Error fetching films:', e);
                setFilms([]);
            } finally {
                setLoading(false);
            }
        }

        fetchFilms();
    }, [categoryTitle, currentPage]);

    if (loading) {
        return (
            <>
                <Navbar />
                <main className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black pt-24 pb-20">
                    <div className="container mx-auto px-4 md:px-8 lg:px-16">
                        <div className="mb-8">
                            <div className="h-12 w-64 bg-zinc-800 rounded animate-pulse mb-2" />
                            <div className="h-6 w-32 bg-zinc-800 rounded animate-pulse" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                            {[...Array(24)].map((_, i) => (
                                <MovieCardSkeleton key={i} />
                            ))}
                        </div>
                    </div>
                </main>
            </>
        );
    }

    if (films.length === 0 && !loading) {
        notFound();
    }

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
            scrollToTop();
        }
    };

    return (
        <>
            <Navbar />

            <main className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black pt-24 pb-20">
                <div className="container mx-auto px-4 md:px-8 lg:px-16">
                    {/* Header */}
                    <div className="mb-8 md:mb-12">
                        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-2">
                            {categoryTitle}
                        </h1>
                        <p className="text-gray-400 text-sm md:text-base">
                            {totalFilms > 0 ? `${totalFilms.toLocaleString()} films available` : 'Browsing films'}
                            {totalPages > 1 && ` • Page ${currentPage} of ${totalPages}`}
                        </p>
                    </div>

                    {/* Films Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 md:gap-6 mb-12">
                        {films.map((film: Film, index: number) => (
                            <MovieCard
                                key={film.url}
                                data={film}
                                index={index}
                                priority={index < 12}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                            {/* Previous Button */}
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="px-4 py-2 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700
                         disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Previous
                            </button>

                            {/* Page Numbers */}
                            {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => {
                                // Logic to show relevant page numbers
                                let pageNum;
                                if (totalPages <= 10) {
                                    pageNum = i + 1;
                                } else {
                                    // Complex pagination logic for many pages
                                    if (currentPage <= 6) {
                                        pageNum = i + 1;
                                    } else if (currentPage >= totalPages - 4) {
                                        pageNum = totalPages - 9 + i;
                                    } else {
                                        pageNum = currentPage - 5 + i;
                                    }
                                }

                                if (pageNum > totalPages) return null;

                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => handlePageChange(pageNum)}
                                        className={`px-4 py-2 rounded-lg transition-colors ${currentPage === pageNum
                                                ? 'bg-red-600 text-white'
                                                : 'bg-zinc-800 text-white hover:bg-zinc-700'
                                            }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}

                            {/* Next Button */}
                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700
                         disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
