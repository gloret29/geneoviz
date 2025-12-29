'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, User, Calendar, MapPin, Heart, Users, ChevronRight,
    ArrowUpCircle, ArrowDownCircle, Info, Sparkles
} from 'lucide-react';
import { Individual, GenealogyData } from '@/lib/gedcom-parser';

interface DetailsPanelProps {
    individualId: string | null;
    data: GenealogyData;
    onClose: () => void;
    onSelectIndividual: (id: string) => void;
}

export default function DetailsPanel({ individualId, data, onClose, onSelectIndividual }: DetailsPanelProps) {
    const individual = individualId ? data.individuals.get(individualId) : null;

    if (!individual) return null;

    const isMale = individual.sex === 'M';
    const isFemale = individual.sex === 'F';

    // Get family links
    const parentsFamily = individual.parentsFamilyId ? data.families.get(individual.parentsFamilyId) : null;
    const father = parentsFamily?.husbandId ? data.individuals.get(parentsFamily.husbandId) || null : null;
    const mother = parentsFamily?.wifeId ? data.individuals.get(parentsFamily.wifeId) || null : null;

    const familiesAsSpouse = individual.familiesAsSpouse.map(famId => data.families.get(famId)).filter(Boolean);

    return (
        <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute right-0 top-0 bottom-0 w-full sm:w-[450px] bg-slate-900/95 backdrop-blur-2xl border-l border-white/10 z-[100] shadow-2xl overflow-hidden flex flex-col"
        >
            {/* Header / Banner */}
            <div className={`h-32 w-full relative overflow-hidden bg-gradient-to-br ${isMale ? 'from-blue-600/20 to-indigo-900/40' :
                isFemale ? 'from-pink-600/20 to-rose-900/40' :
                    'from-slate-600/20 to-slate-900/40'
                }`}>
                <div className="absolute inset-0 opacity-20 pointer-events-none">
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/20 blur-3xl rounded-full" />
                    <div className="absolute left-20 bottom-0 w-20 h-20 bg-blue-500/20 blur-2xl rounded-full" />
                </div>

                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white/70 hover:text-white transition-all z-10 backdrop-blur-md"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Profile Content */}
            <div className="flex-1 overflow-y-auto px-6 pb-12 -mt-12 relative z-10">
                <div className="flex flex-col items-center">
                    <div className={`w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl border-4 ${isMale ? 'bg-blue-600/20 border-blue-500/30 text-blue-400' :
                        isFemale ? 'bg-pink-600/20 border-pink-500/30 text-pink-400' :
                            'bg-slate-700/20 border-slate-600/30 text-slate-400'
                        } backdrop-blur-xl mb-4`}>
                        <User size={48} />
                    </div>
                    <h2 className="text-2xl font-black text-center text-white tracking-tight">
                        {individual.firstName}
                    </h2>
                    <h3 className="text-xl font-medium text-slate-400 uppercase tracking-widest text-center mb-6">
                        {individual.lastName}
                    </h3>

                    <div className="flex gap-2 mb-8">
                        <button
                            onClick={() => onSelectIndividual(individual.id)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-50 hover:text-blue-600 transition-all font-bold text-sm rounded-xl flex items-center gap-2 shadow-lg shadow-blue-500/20"
                        >
                            <Sparkles size={16} />
                            Définir comme pivot
                        </button>
                    </div>
                </div>

                {/* Info Grid */}
                <div className="space-y-6">
                    {/* Birth / Death */}
                    <div className="grid grid-cols-1 gap-4">
                        <InfoCard
                            icon={<ArrowUpCircle className="text-emerald-400" size={18} />}
                            title="Naissance"
                            date={individual.birthDate}
                            place={individual.birthPlace}
                        />
                        <InfoCard
                            icon={<ArrowDownCircle className="text-rose-400" size={18} />}
                            title="Décès"
                            date={individual.deathDate}
                            place={individual.deathPlace}
                        />
                    </div>

                    {/* Parents */}
                    <SectionTitle icon={<Users size={18} />} title="Parents" />
                    <div className="grid grid-cols-2 gap-3">
                        <EntityLink
                            label="Père"
                            person={father}
                            onClick={() => father && onSelectIndividual(father.id)}
                        />
                        <EntityLink
                            label="Mère"
                            person={mother}
                            onClick={() => mother && onSelectIndividual(mother.id)}
                        />
                    </div>

                    {/* Unions & Children */}
                    {familiesAsSpouse.length > 0 && (
                        <>
                            <SectionTitle icon={<Heart size={18} />} title="Unions & Descendance" />
                            <div className="space-y-4">
                                {familiesAsSpouse.map((fam, idx) => {
                                    if (!fam) return null;
                                    const spouseId = fam.husbandId === individual.id ? fam.wifeId : fam.husbandId;
                                    const spouse = spouseId ? data.individuals.get(spouseId) || null : null;

                                    return (
                                        <div key={idx} className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                            <div className="flex items-center gap-3 mb-3 border-b border-white/5 pb-3">
                                                <div className="w-8 h-8 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400">
                                                    <Heart size={16} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Conjoint(e)</p>
                                                    <button
                                                        onClick={() => spouse && onSelectIndividual(spouse.id)}
                                                        className="text-sm font-bold text-white hover:text-blue-400 transition-colors"
                                                    >
                                                        {spouse ? `${spouse.firstName} ${spouse.lastName}` : 'Inconnu'}
                                                    </button>
                                                </div>
                                            </div>

                                            {fam.children.length > 0 && (
                                                <div className="space-y-2">
                                                    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">Enfants ({fam.children.length})</p>
                                                    <div className="grid grid-cols-1 gap-2">
                                                        {fam.children.map(childId => {
                                                            const child = data.individuals.get(childId);
                                                            if (!child) return null;
                                                            return (
                                                                <button
                                                                    key={childId}
                                                                    onClick={() => onSelectIndividual(childId)}
                                                                    className="flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all group"
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <div className={`w-1.5 h-1.5 rounded-full ${child.sex === 'M' ? 'bg-blue-400' : 'bg-pink-400'}`} />
                                                                        <span className="text-sm text-slate-200">{child.firstName} {child.lastName}</span>
                                                                    </div>
                                                                    <ChevronRight size={14} className="text-slate-600 group-hover:text-white transition-colors" />
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode, title: string }) {
    return (
        <div className="flex items-center gap-2 mb-3">
            <div className="text-blue-400">{icon}</div>
            <h4 className="font-bold text-xs uppercase tracking-[0.2em] text-slate-400">{title}</h4>
        </div>
    );
}

function InfoCard({ icon, title, date, place }: { icon: React.ReactNode, title: string, date?: string, place?: string }) {
    if (!date && !place) return null;
    return (
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-4">
            <div className="mt-1">{icon}</div>
            <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">{title}</p>
                <p className="text-sm font-bold text-white mb-0.5">{date || 'Date inconnue'}</p>
                {place && (
                    <div className="flex items-start gap-1 text-slate-400">
                        <MapPin size={12} className="mt-0.5 shrink-0" />
                        <span className="text-xs text-slate-400 leading-tight">{place}</span>
                    </div>
                )}
            </div>
        </div>
    );
}

function EntityLink({ label, person, onClick }: { label: string, person: Individual | null, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            disabled={!person}
            className={`flex flex-col items-start p-3 rounded-2xl border transition-all text-left ${person
                ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-blue-500/30 group'
                : 'bg-slate-900/50 border-white/5 opacity-50 cursor-not-allowed'
                }`}
        >
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">{label}</p>
            {person ? (
                <>
                    <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
                        {person.firstName}
                    </p>
                    <p className="text-xs text-slate-400 uppercase tracking-tighter line-clamp-1">
                        {person.lastName}
                    </p>
                </>
            ) : (
                <p className="text-sm text-slate-600 font-medium">Non renseigné</p>
            )}
        </button>
    );
}
