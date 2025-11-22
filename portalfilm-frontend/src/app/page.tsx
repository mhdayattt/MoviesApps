import { Suspense } from 'react';
import Link from 'next/link';
import MovieCard from '@/components/MovieCard';
import { Film } from '@/types';
import Navbar from '@/components/Navbar';
import HeroCarousel from '@/components/HeroCarousel';
import MovieRow from '@/components/MovieRow';

async function getFilms(): Promise<{ data: Film[] }> {
  try {
    const res = await fetch(`${process.env.API_URL || 'http://localhost:5000'}/api/films`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch films: ${res.status}`);
    }

    return await res.json();
  } catch (e) {
    console.error('Error fetching films:', e);
    return { data: [] };
  }
}

// Skeleton Loader Component
function MovieCardSkeleton() {
  return (
    <div className="flex-shrink-0 w-[160px] h-[240px] sm:w-[180px] sm:h-[270px] 
                    md:w-[200px] md:h-[300px] lg:w-[220px] lg:h-[330px] 
                    xl:w-[240px] xl:h-[360px] bg-zinc-800 rounded-2xl animate-pulse" />
  );
}

export default async function Home() {
  const { data } = await getFilms();

  // Grouping Films by Category Title
  const categories: Record<string, Film[]> = {};

  if (Array.isArray(data)) {
    data.forEach((film: Film) => {
      if (!categories[film.category_title]) {
        categories[film.category_title] = [];
      }
      categories[film.category_title].push(film);
    });
  }

  // Get top 10 films for featured carousel
  const featuredFilms = Array.isArray(data) ? data.slice(0, 10) : [];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black pb-20">
        {/* Hero Carousel */}
        {featuredFilms.length > 0 && <HeroCarousel films={featuredFilms} />}

        {/* Rows Section */}
        <section className="relative z-10 px-4 md:px-8 lg:px-16 
                           space-y-8 md:space-y-12 lg:space-y-16 
                           mt-8 md:mt-0">
          <Suspense fallback={
            <div className="space-y-8">
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <div className="h-8 w-48 bg-zinc-800 animate-pulse mb-4 rounded" />
                  <div className="flex gap-3 md:gap-4">
                    {[...Array(6)].map((_, j) => (
                      <MovieCardSkeleton key={j} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          }>
            {Object.entries(categories).map(([catTitle, categoryFilms]) => (
              <MovieRow
                key={catTitle}
                title={catTitle}
                films={categoryFilms.slice(0, 24)}
                totalFilms={categoryFilms.length}
              />
            ))}
          </Suspense>
        </section>
      </main>
    </>
  );
}