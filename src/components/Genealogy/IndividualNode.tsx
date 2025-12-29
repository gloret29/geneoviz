import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Individual } from '@/lib/gedcom-parser';
import { User, Calendar, MapPin } from 'lucide-react';

interface IndividualNodeProps {
    data: {
        individual: Individual;
        isRoot?: boolean;
        isSelected?: boolean;
    };
}

export const IndividualNode = memo(({ data }: IndividualNodeProps) => {
    const { individual, isRoot, isSelected } = data;
    const isMale = individual.sex === 'M';
    const isFemale = individual.sex === 'F';

    return (
        <div className={`
            relative group transition-all duration-500
            ${isSelected ? 'scale-110' : ''}
        `}>
            {/* Connection Status Ring */}
            {isRoot && (
                <div className="absolute -inset-4 bg-blue-500/10 rounded-[2rem] blur-xl animate-pulse" />
            )}

            <div className={`
                min-w-[260px] p-4 rounded-2xl border-2 transition-all duration-300 shadow-2xl relative
                ${isRoot
                    ? 'border-blue-500 ring-4 ring-blue-500/20 bg-slate-900 shadow-blue-500/20'
                    : isSelected
                        ? 'border-white/50 bg-slate-800 ring-4 ring-white/10'
                        : 'border-slate-800 bg-slate-900/80 backdrop-blur-md hover:border-slate-700'
                }
            `}>
                <Handle
                    type="target"
                    position={Position.Top}
                    className="!w-3 !h-3 !bg-slate-700 !border-2 !border-slate-900 group-hover:!bg-blue-500 transition-colors"
                />

                <div className="flex items-start gap-3">
                    {/* Avatar slot */}
                    <div className={`
                        shrink-0 w-12 h-12 rounded-xl flex items-center justify-center shadow-inner transition-colors
                        ${isMale
                            ? 'bg-blue-500/10 text-blue-400 group-hover:bg-blue-500 group-hover:text-white'
                            : isFemale
                                ? 'bg-pink-500/10 text-pink-400 group-hover:bg-pink-500 group-hover:text-white'
                                : 'bg-slate-700 text-slate-400'
                        }
                    `}>
                        <User size={24} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-0.5">
                            {individual.id}
                        </div>
                        <div className="font-bold text-sm text-slate-200 truncate group-hover:text-white">
                            {individual.firstName}
                        </div>
                        <div className="font-black text-lg text-white uppercase tracking-tight leading-none truncate">
                            {individual.lastName}
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
                            {individual.birthDate && (
                                <div className="flex items-center gap-1.5 text-slate-400">
                                    <Calendar size={12} className="text-emerald-500/70" />
                                    <span className="text-[10px] font-medium">* {individual.birthDate}</span>
                                </div>
                            )}
                            {individual.deathDate && (
                                <div className="flex items-center gap-1.5 text-slate-400">
                                    <Calendar size={12} className="text-rose-500/70" />
                                    <span className="text-[10px] font-medium">† {individual.deathDate}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Relation Dots Indicators */}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                    {individual.familiesAsSpouse.length > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.5)]" />
                    )}
                    {individual.parentsFamilyId && (
                        <div className="w-2 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                    )}
                </div>

                <Handle
                    type="source"
                    position={Position.Bottom}
                    className="!w-3 !h-3 !bg-slate-700 !border-2 !border-slate-900 group-hover:!bg-blue-500 transition-colors"
                />
            </div>
        </div>
    );
});

IndividualNode.displayName = 'IndividualNode';
