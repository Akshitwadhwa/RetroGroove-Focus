import React, { useState, useEffect, useRef } from 'react';
import { Search, Music, Loader2, X, PlusCircle, ListMusic, Play, Disc3 } from 'lucide-react';
import { getArtworkUrl } from '../services/audius';
import {
  getSpotifyPlaylistTracks,
  getSpotifyUserPlaylists,
  searchSpotifyTracks,
} from '../services/spotify';
import type { SpotifyPlaylist } from '../services/spotify';
import { AudiusTrack } from '../types';

interface TrackSearchProps {
  onSelectTrack: (track: AudiusTrack) => void;
  onAddToQueue: (track: AudiusTrack) => void;
  onAddPlaylistToQueue: (tracks: AudiusTrack[]) => void;
  onPlayPlaylist: (playlist: SpotifyPlaylist) => void;
  currentTrack: AudiusTrack | null;
  spotifyAuthenticated?: boolean;
}

const getPlaylistErrorMessage = (error: unknown, request: 'list' | 'tracks' = 'list'): string => {
  if (error instanceof Error && error.message.includes('(403)') && request === 'tracks') {
    return 'Spotify does not allow this app to read tracks from this playlist. Use Play to start it directly; adding all tracks to the queue only works for playlists you own or collaborate on. If this playlist is yours, reconnect Spotify in Settings to grant playlist permissions.';
  }
  if (error instanceof Error && error.message.includes('(403)')) {
    return 'Spotify denied playlist access. Disconnect and reconnect Spotify in Settings to grant playlist permissions.';
  }
  if (error instanceof Error && error.message.includes('(401)')) {
    return 'Your Spotify session expired. Disconnect and reconnect Spotify in Settings.';
  }
  return error instanceof Error ? error.message : 'Could not load Spotify playlists.';
};

const TrackSearch: React.FC<TrackSearchProps> = ({
  onSelectTrack,
  onAddToQueue,
  onAddPlaylistToQueue,
  onPlayPlaylist,
  currentTrack,
  spotifyAuthenticated = false,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AudiusTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaylistPanelOpen, setIsPlaylistPanelOpen] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[] | null>(null);
  const [playlistsLoading, setPlaylistsLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [playlistActionError, setPlaylistActionError] = useState<string | null>(null);
  const [activePlaylistAction, setActivePlaylistAction] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const playlistTracksCache = useRef(new Map<string, AudiusTrack[]>());

  const loadPlaylists = async () => {
    setPlaylistsLoading(true);
    setPlaylistError(null);
    try {
      setPlaylists(await getSpotifyUserPlaylists());
    } catch (error) {
      setPlaylistError(getPlaylistErrorMessage(error));
    } finally {
      setPlaylistsLoading(false);
    }
  };

  const handlePlaylistAction = async (
    playlist: SpotifyPlaylist,
    action: 'queue' | 'play'
  ) => {
    if (action === 'play') {
      onPlayPlaylist(playlist);
      setIsPlaylistPanelOpen(false);
      return;
    }

    setActivePlaylistAction(`${playlist.id}:${action}`);
    setPlaylistActionError(null);

    try {
      let tracks = playlistTracksCache.current.get(playlist.id);
      if (!tracks) {
        tracks = await getSpotifyPlaylistTracks(playlist.id);
        playlistTracksCache.current.set(playlist.id, tracks);
      }

      if (tracks.length === 0) {
        throw new Error('This playlist has no playable tracks.');
      }

      onAddPlaylistToQueue(tracks);
    } catch (error) {
      setPlaylistActionError(getPlaylistErrorMessage(error, 'tracks'));
    } finally {
      setActivePlaylistAction(null);
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length > 2) {
        setLoading(true);
        const tracks = spotifyAuthenticated ? await searchSpotifyTracks(query) : [];
        
        setResults(tracks);
        setLoading(false);
        setIsOpen(true);
      } else {
        setResults([]);
        setIsOpen(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, spotifyAuthenticated]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsPlaylistPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="absolute top-24 md:top-6 left-1/2 -translate-x-1/2 w-full max-w-md z-40 px-4" ref={searchRef}>
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-charcoal/50">
          <Search size={18} />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-20 py-3 border-2 border-charcoal/10 rounded-full leading-5 bg-white/80 backdrop-blur-sm placeholder-charcoal/40 focus:outline-none focus:border-retro-orange focus:ring-0 sm:text-sm transition-colors font-mono shadow-sm"
          placeholder="Search Spotify tracks..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setIsOpen(true); }}
        />
        <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1">
          <button
            type="button"
            className={`p-1 transition-colors ${isPlaylistPanelOpen ? 'text-retro-orange' : 'text-charcoal/50 hover:text-retro-orange'}`}
            onClick={() => {
              const opening = !isPlaylistPanelOpen;
              setIsPlaylistPanelOpen(opening);
              setIsOpen(false);
              if (opening && spotifyAuthenticated && playlists === null && !playlistsLoading) {
                void loadPlaylists();
              }
            }}
            aria-label="Browse Spotify playlists"
            aria-expanded={isPlaylistPanelOpen}
            title="Your Spotify playlists"
          >
            <ListMusic size={18} />
          </button>
          {query && (
            <button
              className="text-charcoal/50 hover:text-retro-orange transition-colors p-1"
              onClick={() => { setQuery(''); setResults([]); }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {isPlaylistPanelOpen && (
        <div className="absolute mt-2 w-full bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-charcoal/5 overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-charcoal/5">
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal/70">
              Your Spotify playlists
            </p>
            {playlists && <span className="text-[10px] text-charcoal/40">{playlists.length}</span>}
          </div>

          {!spotifyAuthenticated ? (
            <p className="p-4 text-center text-charcoal/50 text-sm">
              Connect Spotify from Settings to access your playlists.
            </p>
          ) : playlistsLoading ? (
            <div className="p-4 flex justify-center items-center text-charcoal/50">
              <Loader2 className="animate-spin mr-2" size={18} />
              <span>Loading your playlists...</span>
            </div>
          ) : playlistError ? (
            <div className="p-4 text-center">
              <p className="text-xs text-retro-orange">{playlistError}</p>
              <button
                type="button"
                onClick={() => void loadPlaylists()}
                className="mt-2 text-xs font-bold text-charcoal hover:text-retro-orange"
              >
                Try again
              </button>
            </div>
          ) : playlists?.length ? (
            <>
              <ul className="max-h-[55vh] overflow-y-auto divide-y divide-charcoal/5">
                {playlists.map((playlist) => (
                  <li key={playlist.id} className="p-3">
                    <div className="flex items-center gap-3">
                      {playlist.imageUrl ? (
                        <img
                          src={playlist.imageUrl}
                          alt=""
                          loading="lazy"
                          className="w-11 h-11 rounded-md object-cover border border-charcoal/10"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-md bg-charcoal/5 flex items-center justify-center text-charcoal/50">
                          <Disc3 size={22} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold truncate text-charcoal">{playlist.name}</p>
                        <p className="text-[10px] text-charcoal/50">
                          {playlist.totalTracks} tracks
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={activePlaylistAction !== null}
                        onClick={() => void handlePlaylistAction(playlist, 'queue')}
                        className="px-2.5 py-1 rounded-full border border-charcoal/10 text-[10px] font-bold text-charcoal/70 hover:text-retro-orange disabled:opacity-50"
                      >
                        {activePlaylistAction === `${playlist.id}:queue` ? 'Adding...' : 'Add all to queue'}
                      </button>
                      <button
                        type="button"
                        disabled={activePlaylistAction !== null}
                        onClick={() => void handlePlaylistAction(playlist, 'play')}
                        className="px-2.5 py-1 rounded-full bg-retro-orange text-white text-[10px] font-bold hover:bg-retro-orange/90 disabled:opacity-50 flex items-center gap-1"
                      >
                        {activePlaylistAction === `${playlist.id}:play`
                          ? <Loader2 size={12} className="animate-spin" />
                          : <Play size={12} fill="currentColor" />}
                        Play
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {playlistActionError && (
                <p className="p-3 border-t border-charcoal/5 text-xs text-retro-orange">
                  {playlistActionError}
                </p>
              )}
            </>
          ) : (
            <p className="p-4 text-center text-charcoal/50 text-sm">No playlists found.</p>
          )}
        </div>
      )}

      {/* Results Dropdown */}
      {(isOpen || loading) && !isPlaylistPanelOpen && (
        <div className="absolute mt-2 w-full bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-charcoal/5 overflow-hidden max-h-80 overflow-y-auto">
          {loading ? (
            <div className="p-4 flex justify-center items-center text-charcoal/50">
              <Loader2 className="animate-spin mr-2" size={20} />
              <span>Digging crates...</span>
            </div>
          ) : results.length > 0 ? (
            <ul className="divide-y divide-charcoal/5">
              {results.map((track) => (
                <li
                  key={track.id}
                  className="hover:bg-matcha cursor-pointer transition-colors p-3 flex items-center gap-3"
                  onClick={() => {
                    onSelectTrack(track);
                    setIsOpen(false);
                    setQuery('');
                  }}
                >
                  <img
                    src={getArtworkUrl(track)}
                    alt={track.title}
                    className="w-10 h-10 rounded-md object-cover border border-charcoal/10"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate text-charcoal">{track.title}</p>
                    <p className="text-xs text-charcoal/60 truncate">{track.user.name}</p>
                    {!track.preview_url && (
                      <p className="text-[10px] text-charcoal/40">Full playback via Spotify player</p>
                    )}
                  </div>
                  {currentTrack?.id === track.id ? (
                    <div className="text-retro-orange">
                      <Music size={16} />
                    </div>
                  ) : (
                    <button
                      className="text-charcoal/40 hover:text-retro-orange transition-colors p-1"
                      title="Add to Queue"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToQueue(track);
                      }}
                    >
                      <PlusCircle size={20} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            query.length > 2 && (
              <div className="p-4 text-center text-charcoal/50 text-sm">
                {spotifyAuthenticated
                  ? 'No tracks found. Try a different artist or title.'
                  : 'Connect Spotify from Settings to search tracks.'}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};

export default TrackSearch;