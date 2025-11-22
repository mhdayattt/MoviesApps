'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import MovieCard from '@/components/MovieCard';
import Navbar from '@/components/Navbar';
import Pagination from '@/components/Pagination';
import { Film } from '@/types';

interface YearApiResponse {
    success: boolean;
    data: Film[];
    currentPage: number;
    totalPages: number;
    totalFilms: number;
    filmsPerPage: number;
}

export default function YearPage() {
    const params = useParams();
    const year = params.year as string;

    const [films, setFilms] = useState<Film[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalFilms, setTotalFilms] = useState(0);

    useEffect(() => {
        const fetchYearFilms = async () => {
            if (!year) return;

            setIsLoading(true);
            setError('');

            try {
                console.log(`Fetching year: ${year}, page: ${currentPage}`);
                const apiUrl = `http://localhost:5000/api/year/${year}?page=${currentPage}`;
                console.log(`API URL: ${apiUrl}`);

                const response = await fetch(apiUrl);
                console.log(`Response status: ${response.status}`);

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data: YearApiResponse = await response.json();
                console.log('Response data:', data);

                if (data.success && data.data) {
                    setFilms(data.data);
                    setTotalPages(data.totalPages);
                    setTotalFilms(data.totalFilms);
                } else {
                    setError('Failed to fetch films');
                }
            } catch (err) {
                console.error('Error fetching year films:', err);
                setError(`Failed to fetch films: ${err instanceof Error ? err.message : 'Unknown error'}`);
            } finally {
                setIsLoading(false);
            }
        };

        fetchYearFilms();
    }, [year, currentPage]); // Re-fetch when page changes

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        // Scroll to top smoothly
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <main className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black">
            <Navbar />

            {/* Header with gradient */}
            <div className="relative pt-24 pb-12 px-4 md:px-8 lg:px-12">
                <div className="absolute inset-0 bg-gradient-to-b from-red-900/20 via-transparent to-transparent" />

                <div className="relative">
                    <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-white mb-2">
                        <span className="text-red-500">{year}</span> Movies
                    </h1>
                    <p className="text-gray-400 text-sm md:text-base">
                        {isLoading
                            ? 'Loading...'
                            : `${totalFilms} movies found • Page ${currentPage} of ${totalPages}`
                        }
                    </p>
                </div>
            </div>

            {/* Content */}
            <div className="px-4 md:px-8 lg:px-12 pb-20">
                {isLoading ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
                            <p className="text-gray-400 text-lg">Loading {year} movies...</p>
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="text-center max-w-md">
                            <div className="text-red-500 text-6xl mb-4">⚠️</div>
                            <p className="text-red-400 text-xl font-semibold mb-2">Error</p>
                            <p className="text-gray-400 break-words">{error}</p>
                            <p className="text-gray-500 text-sm mt-4">Check browser console for more details</p>
                        </div>
                    </div>
                ) : films.length === 0 ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="text-center">
                            <div className="text-gray-500 text-6xl mb-4">🎬</div>
                            <p className="text-gray-400 text-xl font-semibold mb-2">No movies found</p>
                            <p className="text-gray-500">Try selecting a different year</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Films Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                            {films.map((film, index) => (
                                <div key={film.url} className="w-full">
                                    <MovieCard
                                        data={film}
                                        index={index}
                                        priority={currentPage === 1 && index < 12}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Pagination */}
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </>
                )}
            </div>
        </main>
    );
}
