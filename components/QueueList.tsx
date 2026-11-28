import React from 'react';
import { AudiusTrack } from '../types';
import { Disc3, ListMusic, X } from 'lucide-react';

interface QueueListProps {
    queue: AudiusTrack[];
    onRemove: (index: number) => void;
    onPlayFromQueue: (index: number) => void;
}

const QueueList: React.FC<QueueListProps> = ({ queue, onRemove, onPlayFromQueue }) => {
    if (queue.length === 0) return null;

    return (
        <div className="w-full max-w-[300px] mt-6 bg-white/40 dark:bg-charcoal/40 backdrop-blur-sm rounded-xl p-4 border border-charcoal/5 dark:border-matcha/5 transition-colors duration-500">
            <div className="flex items-center gap-2 mb-3 text-charcoal/60 dark:text-matcha/60">
                <ListMusic size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Queue ({queue.length})</span>
            </div>
            <p className="mb-2 text-[9px] text-charcoal/45 dark:text-matcha/45">
                Drag a disc to the vinyl, or click it to play.
            </p>
            <ul className="space-y-2 max-h-[150px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-charcoal/20 dark:scrollbar-thumb-matcha/20">
                {queue.map((track, index) => (
                    <li key={`${track.id}-${index}`} className="flex items-center justify-between gap-3 group p-2 rounded-lg hover:bg-white/50 dark:hover:bg-black/20 transition-colors">
                        <button
                            type="button"
                            draggable
                            onClick={() => onPlayFromQueue(index)}
                            onDragStart={(event) => {
                                event.dataTransfer.setData('text/plain', String(index));
                                event.dataTransfer.effectAllowed = 'move';
                            }}
                            className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-charcoal/15 bg-vinyl-black shadow-sm cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-retro-orange"
                            aria-label={`Play ${track.title} by ${track.user.name}`}
                            title="Drag onto the vinyl to play, or click to play"
                        >
                            {track.artwork?.['150x150'] ? (
                                <img
                                    src={track.artwork['150x150']}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full rounded-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-matcha/70">
                                    <Disc3 size={22} />
                                </div>
                            )}
                            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 bg-matcha shadow-sm" />
                        </button>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold truncate text-charcoal dark:text-matcha">{track.title}</p>
                            <p className="text-[10px] text-charcoal/60 dark:text-matcha/60 truncate">{track.user.name}</p>
                        </div>
                        <button
                            onClick={() => onRemove(index)}
                            className="text-charcoal/40 dark:text-matcha/40 hover:text-retro-orange dark:hover:text-retro-orange opacity-0 group-hover:opacity-100 transition-all"
                            aria-label="Remove from queue"
                        >
                            <X size={14} />
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default QueueList;
