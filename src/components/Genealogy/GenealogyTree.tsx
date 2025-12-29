'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
    ReactFlow,
    Panel,
    useNodesState,
    useEdgesState,
    Background,
    Controls,
    Node,
    Edge,
    MarkerType,
    BackgroundVariant,
    MiniMap,
    useReactFlow,
    ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { GenealogyData } from '@/lib/gedcom-parser';
import { IndividualNode } from './IndividualNode';
import DetailsPanel from './DetailsPanel';
import {
    Maximize, Users, Search, Map as MapIcon,
    History, ChevronLeft, Download, Filter,
    TrendingUp, Award, Calendar, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const nodeTypes = {
    individual: IndividualNode,
};

interface GenealogyTreeProps {
    data: GenealogyData;
}

function GenealogyTreeContent({ data }: GenealogyTreeProps) {
    const { fitView } = useReactFlow();
    const [rootId, setRootId] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [history, setHistory] = useState<string[]>([]);
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [showMiniMap, setShowMiniMap] = useState(false);

    // Initialize with the first individual found if none set
    useEffect(() => {
        if (!rootId && data.individuals.size > 0) {
            const firstId = Array.from(data.individuals.keys())[0];
            setRootId(firstId);
        }
    }, [data, rootId]);

    // Layout algorithm: Pedigree view (Ancestors up, Descendants down)
    const layoutTree = useCallback((centerId: string) => {
        const newNodes: Node[] = [];
        const newEdges: Edge[] = [];
        const visited = new Set<string>();

        const NODE_WIDTH = 260;
        const HORIZONTAL_GAP = 60;
        const VERTICAL_GAP = 200;

        const addIndividualNode = (id: string, x: number, y: number, isRoot = false) => {
            if (visited.has(id)) return true;

            const ind = data.individuals.get(id);
            if (!ind) return false;

            visited.add(id);
            newNodes.push({
                id,
                type: 'individual',
                position: { x, y },
                data: {
                    individual: ind,
                    isRoot,
                    isSelected: selectedId === id
                },
            });
            return true;
        };

        // Recursive ancestors
        const drawAncestors = (id: string, x: number, y: number, level: number, offset: number) => {
            if (level > 4) return;
            const ind = data.individuals.get(id);
            if (!ind || !ind.parentsFamilyId) return;

            const fam = data.families.get(ind.parentsFamilyId);
            if (!fam) return;

            const fatherId = fam.husbandId;
            const motherId = fam.wifeId;
            const parentY = y - VERTICAL_GAP;
            const spread = offset / 2;

            if (fatherId && addIndividualNode(fatherId, x - spread, parentY)) {
                newEdges.push({
                    id: `e-anc-${fatherId}-${id}`,
                    source: fatherId,
                    target: id,
                    style: { stroke: '#334155', strokeWidth: 2 },
                    animated: true,
                });
                drawAncestors(fatherId, x - spread, parentY, level + 1, spread);
            }

            if (motherId && addIndividualNode(motherId, x + spread, parentY)) {
                newEdges.push({
                    id: `e-anc-${motherId}-${id}`,
                    source: motherId,
                    target: id,
                    style: { stroke: '#334155', strokeWidth: 2 },
                    animated: true,
                });
                drawAncestors(motherId, x + spread, parentY, level + 1, spread);
            }
        };

        // Recursive descendants
        const drawDescendants = (id: string, x: number, y: number, level: number, offset: number) => {
            if (level > 3) return;
            const ind = data.individuals.get(id);
            if (!ind || !ind.familiesAsSpouse) return;

            ind.familiesAsSpouse.forEach((famId, fIdx) => {
                const fam = data.families.get(famId);
                if (!fam || !fam.children) return;

                const children = fam.children;
                const totalWidth = (children.length - 1) * (NODE_WIDTH + HORIZONTAL_GAP);
                const startX = x - totalWidth / 2 + (fIdx * 20);

                children.forEach((childId, cIdx) => {
                    const childX = startX + cIdx * (NODE_WIDTH + HORIZONTAL_GAP);
                    const childY = y + VERTICAL_GAP;

                    if (addIndividualNode(childId, childX, childY)) {
                        newEdges.push({
                            id: `e-desc-${id}-${childId}`,
                            source: id,
                            target: childId,
                            style: { stroke: '#334155', strokeWidth: 2 },
                        });
                        drawDescendants(childId, childX, childY, level + 1, offset / 2);
                    }
                });
            });
        };

        if (addIndividualNode(centerId, 0, 0, true)) {
            drawAncestors(centerId, 0, 0, 1, (NODE_WIDTH + HORIZONTAL_GAP) * 8);
            drawDescendants(centerId, 0, 0, 1, (NODE_WIDTH + HORIZONTAL_GAP) * 6);
        }

        setNodes(newNodes);
        setEdges(newEdges);

        setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 50);
    }, [data, setNodes, setEdges, fitView, selectedId]);

    useEffect(() => {
        if (rootId) {
            layoutTree(rootId);
        }
    }, [rootId, layoutTree]);

    const handleSelectIndividual = useCallback((id: string) => {
        if (rootId && rootId !== id) {
            setHistory(prev => [rootId, ...prev.slice(0, 19)]);
        }
        setRootId(id);
        setSelectedId(id);
    }, [rootId]);

    const handleGoBack = () => {
        if (history.length > 0) {
            const previous = history[0];
            setHistory(prev => prev.slice(1));
            setRootId(previous);
            setSelectedId(previous);
        }
    };

    const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
        setSelectedId(node.id);
    }, []);

    const filteredIndividuals = useMemo(() => {
        return Array.from(data.individuals.values())
            .filter(ind =>
                ind.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ind.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ind.lastName.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .slice(0, 100);
    }, [data.individuals, searchTerm]);

    // Statistics computation
    const stats = useMemo(() => {
        const total = data.individuals.size;
        const males = Array.from(data.individuals.values()).filter(i => i.sex === 'M').length;
        const females = total - males;
        const withBirth = Array.from(data.individuals.values()).filter(i => !!i.birthDate).length;
        return { total, males, females, withBirth };
    }, [data.individuals]);

    return (
        <div className="w-full h-full flex bg-slate-950 overflow-hidden rounded-3xl border border-slate-800 shadow-2xl relative">
            {/* Left Sidebar - Improved */}
            <AnimatePresence>
                {isSidebarOpen && (
                    <motion.div
                        initial={{ x: -400 }}
                        animate={{ x: 0 }}
                        exit={{ x: -400 }}
                        className="absolute left-0 top-0 bottom-0 w-80 bg-slate-950/95 backdrop-blur-2xl border-r border-white/5 z-[60] flex flex-col shadow-2xl"
                    >
                        <div className="p-6 border-b border-white/5">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h3 className="font-bold text-xl text-white tracking-tight">Répertoire</h3>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Base de données</p>
                                </div>
                                <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-white/5 rounded-xl text-slate-400 group">
                                    <Maximize size={18} className="rotate-45 group-hover:scale-110 transition-transform" />
                                </button>
                            </div>

                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={16} />
                                <input
                                    type="text"
                                    placeholder="Nom, prénom..."
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500/50 outline-none text-white transition-all"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Quick Stats in Sidebar */}
                        <div className="px-6 py-4 flex gap-4 border-b border-white/5 bg-white/2">
                            <div className="flex-1">
                                <p className="text-[9px] text-slate-500 uppercase font-black mb-1">Total</p>
                                <p className="text-lg font-bold text-white">{stats.total}</p>
                            </div>
                            <div className="flex-1">
                                <p className="text-[9px] text-slate-500 uppercase font-black mb-1">Hommes</p>
                                <p className="text-lg font-bold text-blue-400">{stats.males}</p>
                            </div>
                            <div className="flex-1">
                                <p className="text-[9px] text-slate-500 uppercase font-black mb-1">Femmes</p>
                                <p className="text-lg font-bold text-pink-400">{stats.females}</p>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-1">
                            {filteredIndividuals.map(ind => (
                                <button
                                    key={ind.id}
                                    onClick={() => handleSelectIndividual(ind.id)}
                                    className={`w-full text-left p-3 rounded-xl transition-all group flex items-center gap-3 ${selectedId === ind.id
                                        ? 'bg-blue-600 shadow-lg shadow-blue-500/20'
                                        : 'hover:bg-white/5'
                                        }`}
                                >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selectedId === ind.id ? 'bg-white/20' : ind.sex === 'M' ? 'bg-blue-500/10 text-blue-400' : 'bg-pink-500/10 text-pink-400'
                                        }`}>
                                        <User size={14} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className={`font-bold text-sm truncate ${selectedId === ind.id ? 'text-white' : 'text-slate-200'}`}>
                                            {ind.firstName} {ind.lastName}
                                        </div>
                                        <div className={`text-[10px] ${selectedId === ind.id ? 'text-white/60' : 'text-slate-500'}`}>
                                            {ind.birthDate || 'Pas de date'}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="flex-1 relative h-full">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeClick={onNodeClick}
                    nodeTypes={nodeTypes}
                    fitView
                    className="bg-[#020617]"
                >
                    <Background color="#1e293b" variant={BackgroundVariant.Dots} gap={20} size={1} />

                    {showMiniMap && (
                        <MiniMap
                            nodeStrokeColor="#1e293b"
                            nodeColor="#0f172a"
                            maskColor="rgba(0, 0, 0, 0.7)"
                            style={{
                                backgroundColor: '#020617',
                                borderRadius: '1rem',
                                border: '1px solid rgba(255,255,255,0.1)'
                            }}
                        />
                    )}

                    <Panel position="top-left" className="flex flex-col gap-3">
                        <div className="flex gap-2">
                            <button
                                onClick={() => setIsSidebarOpen(true)}
                                className="bg-slate-900/80 backdrop-blur-xl hover:bg-slate-800 text-white p-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2 font-bold transition-all hover:scale-105 active:scale-95"
                            >
                                <Users size={20} className="text-blue-400" />
                                <span className="text-sm">Explorateur</span>
                            </button>

                            {history.length > 0 && (
                                <button
                                    onClick={handleGoBack}
                                    className="bg-slate-900/80 backdrop-blur-xl hover:bg-slate-800 text-white p-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2 font-bold transition-all hover:scale-105 active:scale-95"
                                    title="Retourner à la vue précédente"
                                >
                                    <History size={20} className="text-emerald-400" />
                                </button>
                            )}
                        </div>

                        {/* Breadcrumbs-style current root */}
                        {rootId && (
                            <div className="bg-white/5 backdrop-blur-md px-4 py-2 rounded-xl border border-white/5 flex items-center gap-2 shadow-sm">
                                <TrendingUp size={14} className="text-blue-400" />
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Focus sur</span>
                                <span className="text-xs font-bold text-white">
                                    {data.individuals.get(rootId)?.firstName} {data.individuals.get(rootId)?.lastName}
                                </span>
                            </div>
                        )}
                    </Panel>

                    <Panel position="bottom-right" className="flex flex-col gap-2 p-2">
                        <button
                            onClick={() => setShowMiniMap(!showMiniMap)}
                            className={`p-3 rounded-2xl shadow-xl border transition-all ${showMiniMap ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-900/80 text-slate-400 border-white/10'
                                }`}
                        >
                            <MapIcon size={20} />
                        </button>
                    </Panel>

                    <Controls
                        className="!bg-slate-900/80 !backdrop-blur-xl !border !border-white/10 !rounded-2xl !p-1 !shadow-2xl"
                    />
                </ReactFlow>
            </div>

            {/* Right Panel - Details */}
            <AnimatePresence>
                {selectedId && (
                    <DetailsPanel
                        individualId={selectedId}
                        data={data}
                        onClose={() => setSelectedId(null)}
                        onSelectIndividual={handleSelectIndividual}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

export default function GenealogyTree(props: GenealogyTreeProps) {
    return (
        <ReactFlowProvider>
            <GenealogyTreeContent {...props} />
        </ReactFlowProvider>
    );
}
