import { z } from "zod";

export const MAX_SONG_LENGTH = 200;

export function spotifyTrackLink(song: string): string | null {
  const url = URL.parse(song);
  if (!url || url.origin !== "https://open.spotify.com" || url.username || url.password) return null;
  const track = /^\/(?:intl-[a-z-]+\/)?track\/([a-zA-Z0-9]{22})\/?$/.exec(url.pathname);
  return track ? `https://open.spotify.com/track/${track[1]}` : null;
}

export const SongSuggestion = z.string().trim().max(MAX_SONG_LENGTH, "Usá hasta 200 caracteres.")
  .refine((song) => !/^(?:[a-z][a-z\d+.-]*:\/\/|spotify:|www\.|open\.spotify\.com\/)/i.test(song) || spotifyTrackLink(song) !== null,
    "Pegá el enlace de una canción de Spotify o escribí la canción y el artista.")
  .transform((song) => song ? spotifyTrackLink(song) ?? song : null);
