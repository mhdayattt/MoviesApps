'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { Film } from '@/types';

interface MovieCardFilm extends Film {
  resolution?: string;
  season?: string;
}

const cardVariants: Variants = {
  hidden: { 
    opacity: 0, 
    y: 30,
    scale: 0.95
  },
  visible: { 
    opacity: 1, 
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94]
    }
  },
  hover: {
    y: -12,
    scale: 1.03,
    transition: {
      duration: 0.4,
      ease: [0.34, 1.56, 0.64, 1]
    }
  }
};

const overlayVariants: Variants = {
  hidden: { 
    opacity: 0,
    y: 20
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: "easeOut"
    }
  }
};

const playButtonVariants: Variants = {
  hidden: { scale: 0, opacity: 0 },
  visible: { 
    scale: 1, 
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 15
    }
  }
};

interface MovieCardProps {
  data: MovieCardFilm;
  index?: number;
  priority?: boolean;
}

const MovieCard = React.memo(({ data, index = 0, priority = false }: MovieCardProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  
  const qualityBadge = useMemo(() => {
    return data.quality || data.resolution || 'HD';
  }, [data.quality, data.resolution]);

  const episodeInfo = useMemo(() => {
  if (data.episode && data.season) {
    return `S.${data.season} - E${data.episode.padStart(2, '0')}`;
  }
  if (data.episode) {
    return `EP ${data.episode}`;
  }
  return null;
}, [data.episode, data.season]);


  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover="hover"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="group relative flex-shrink-0
                 w-[160px] h-[240px]
                 sm:w-[180px] sm:h-[270px]
                 md:w-[200px] md:h-[300px]
                 lg:w-[220px] lg:h-[330px]
                 xl:w-[240px] xl:h-[360px]
                 cursor-pointer overflow-hidden rounded-2xl
                 focus-within:ring-2 focus-within:ring-red-500 focus-within:ring-offset-2 
                 focus-within:ring-offset-black
                 shadow-[0_8px_30px_rgb(0,0,0,0.4)] 
                 hover:shadow-[0_20px_60px_rgba(220,38,38,0.4)]
                 transition-shadow duration-500
                 transform-gpu will-change-transform
                 before:absolute before:inset-0 before:z-10 before:rounded-2xl
                 before:border before:border-white/5 before:pointer-events-none"
      aria-label={`${data.title} - ${data.year}`}
      role="article"
    >
      <Link 
        href={`/movie?url=${encodeURIComponent(data.url)}`}
        className="absolute inset-0 z-20"
        prefetch={index < 6}
      >
        <span className="sr-only">{data.title}</span>
      </Link>

      {/* Shimmer Loading Effect */}
      <AnimatePresence>
        {isLoading && !imageError && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-gradient-to-br from-zinc-800 via-zinc-700 to-zinc-800 
                       animate-pulse"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent 
                           animate-shimmer bg-[length:200%_100%]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Movie Poster */}
      {!imageError ? (
        <div className="relative h-full w-full overflow-hidden">
          <Image
            src={data.poster_url}
            alt={`Poster for ${data.title}`}
            fill
            sizes="(max-width: 640px) 160px, (max-width: 768px) 200px, (max-width: 1024px) 220px, 240px"
            className={`object-cover transition-all duration-700 ease-out
                       ${isLoading ? 'opacity-0 scale-110' : 'opacity-100 scale-100'} 
                       group-hover:scale-110 group-hover:brightness-50`}
            loading={priority ? "eager" : "lazy"}
            quality={90}
            placeholder="blur"
            blurDataURL="data:image/webp;base64,UklGRkoAAABXRUJQVlA4WAoAAAAQAAAABwAAZQAAQUxQSC0AAAABFZCX0lYrXgAAAABWUDggNgAAABAAAgAgAAAAAAABAJ0BACAA"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setImageError(true);
              setIsLoading(false);
            }}
          />
          
          {/* Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent 
                         opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
          <div className="absolute inset-0 bg-gradient-to-br from-red-900/0 via-transparent to-purple-900/0 
                         opacity-0 group-hover:opacity-30 transition-opacity duration-700" />
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black 
                     flex flex-col items-center justify-center gap-4 p-4"
        >
          <div className="w-20 h-20 rounded-full bg-red-600/10 flex items-center justify-center
                         border-2 border-red-600/20">
            <svg className="w-10 h-10 text-red-600/60" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"/>
            </svg>
          </div>
          <p className="text-white/60 text-xs text-center font-medium line-clamp-3">
            {data.title}
          </p>
        </motion.div>
      )}

      {/* Quality Badge */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.8, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        className="absolute top-3 left-3 z-30
                   bg-gradient-to-r from-red-600 to-red-500 
                   px-2.5 py-1 rounded-lg
                   text-[10px] sm:text-xs font-black text-white
                   shadow-lg shadow-red-600/50
                   backdrop-blur-md border border-white/20
                   transform group-hover:scale-110 group-hover:shadow-red-600/70
                   transition-all duration-300"
      >
        {qualityBadge}
      </motion.div>

      {/* Episode Badge */}
      {episodeInfo && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
          className="absolute top-3 right-3 z-30
                     bg-black/80 backdrop-blur-md
                     px-2.5 py-1 rounded-lg
                     text-[10px] sm:text-xs font-bold text-white
                     border border-white/20
                     shadow-lg"
        >
          {episodeInfo}
        </motion.div>
      )}

      {/* Play Button - Center */}
      <AnimatePresence>
        {isHovered && (
          <motion.div 
            className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
            variants={playButtonVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
          >
            <div className="relative">
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-red-500/30 rounded-full blur-2xl scale-150" />
              
              {/* Button */}
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 
                             bg-gradient-to-br from-white to-gray-100
                             rounded-full flex items-center justify-center
                             shadow-2xl shadow-black/50
                             border-2 border-white/50
                             group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 sm:w-8 sm:h-8 text-red-600 ml-1" 
                     fill="currentColor" viewBox="0 0 20 20">
                  <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                </svg>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content Overlay - Bottom */}
      <motion.div 
        className="absolute inset-x-0 bottom-0 z-20
                   bg-gradient-to-t from-black via-black/95 to-transparent
                   p-3 sm:p-4
                   opacity-0 group-hover:opacity-100
                   transition-opacity duration-500"
        variants={overlayVariants}
        initial="hidden"
        animate={isHovered ? "visible" : "hidden"}
      >
        <div className="space-y-2 sm:space-y-3">
          {/* Title */}
          <h3 className="font-bold text-white
                         text-xs sm:text-sm md:text-base lg:text-lg
                         leading-tight line-clamp-2
                         drop-shadow-lg">
            {data.title}
          </h3>
          
          {/* Meta Info */}
          <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs flex-wrap">
            {data.rating && (
              <div className="flex items-center gap-1 
                             bg-yellow-500/90 backdrop-blur-sm
                             px-2 py-0.5 sm:py-1 rounded-full
                             shadow-lg shadow-yellow-500/20">
                <svg className="w-3 h-3 text-yellow-100" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-bold text-white">{data.rating}</span>
              </div>
            )}
            
            {data.year && (
              <span className="text-gray-300 bg-white/10 backdrop-blur-sm 
                              px-2 py-0.5 sm:py-1 rounded-full font-medium
                              border border-white/10">
                {data.year}
              </span>
            )}
            
            {data.duration && (
              <span className="text-gray-300 bg-white/10 backdrop-blur-sm 
                              px-2 py-0.5 sm:py-1 rounded-full font-medium
                              border border-white/10">
                {data.duration}
              </span>
            )}
          </div>

          {/* Genres */}
          {data.genre && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5">
              {data.genre.split(',').slice(0, 3).map((g, i) => (
                <span 
                  key={i} 
                  className="text-[9px] sm:text-[10px] text-gray-300 
                            bg-white/10 backdrop-blur-sm
                            px-2 py-0.5 rounded-md
                            border border-white/10
                            font-medium">
                  {g.trim()}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Hover Border Glow */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100
                     transition-opacity duration-500 pointer-events-none z-10
                     shadow-[inset_0_0_20px_rgba(220,38,38,0.3)]" />
    </motion.div>
  );
});

MovieCard.displayName = 'MovieCard';

export default MovieCard;