// src/types/index.ts

export interface Film {
  title: string;
  poster_url: string;
  rating: string;
  year: string;
  url: string;
  category_title: string;
  duration: string;
  season?: string;
  quality?: string; // Opsional karena kadang kosong di list
  episode?: string;  // Tambahkan ini (optional karena hanya untuk series)
  genre?: string;    // Tambahkan ini (optional)
  resolution?: string; // Tambahkan
}

export interface FilmDetail {
  title_clean: string;
  poster_url: string;
  poster_url_detail: string;
  rating_detail: string;
  quality: string;
  resolution: string;
  duration: string;
  countries: string;
  genres_detail: string;
  synopsis_full: string;
  subtitle: string;
  director: string;
  actors: string;
  release_date: string;
  votes: string;
  updated_date: string;
  download_url: string;

  // Player Spesifik
  player_p2p: string;
  player_cast: string;
  player_turbovip: string;
  player_hydrax: string;
  type: string;
  episodes?: Episode[];
}

export interface Episode {
  title: string;
  url: string;
}