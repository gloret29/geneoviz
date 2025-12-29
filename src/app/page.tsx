'use client';

import React, { useState, useCallback } from 'react';
import { parseGedcom, GenealogyData } from '@/lib/gedcom-parser';
import GenealogyTree from '@/components/Genealogy/GenealogyTree';
import { Upload, FileText, ChevronRight, Github, Info, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function GenealogyPage() {
  const [data, setData] = useState<GenealogyData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        try {
          const parsed = parseGedcom(content);
          if (parsed.individuals.size === 0) {
            setError("Aucune donnée généalogique trouvée dans ce fichier. Assurez-vous qu'il s'agit d'un fichier GEDCOM valide.");
          } else {
            setData(parsed);
          }
        } catch (err) {
          setError("Erreur lors de la lecture du fichier GEDCOM. Le format est peut-être invalide.");
        }
        setIsLoading(false);
      };
      reader.readAsText(file);
    } catch (err) {
      setError("Erreur lors de l'ouverture du fichier.");
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <FileText className="text-white" size={20} />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">GénéaFlow</h1>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">Visualiseur GEDCOM Premium</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {data && (
              <button
                onClick={() => setData(null)}
                className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
              >
                Changer de fichier
              </button>
            )}
            <a href="https://github.com" className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400">
              <Github size={20} />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-6 lg:p-10 h-[calc(100vh-4rem)]">
        <AnimatePresence mode="wait">
          {!data ? (
            <motion.div
              key="uploader"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="h-full flex flex-col items-center justify-center max-w-4xl mx-auto"
            >
              <div className="text-center mb-12">
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", damping: 12 }}
                  className="inline-flex p-4 rounded-3xl bg-blue-500/10 border border-blue-500/20 mb-6"
                >
                  <Upload className="text-blue-400" size={48} />
                </motion.div>
                <h2 className="text-5xl font-black mb-4 tracking-tight bg-gradient-to-r from-white via-white to-slate-500 bg-clip-text text-transparent">
                  Explorez votre histoire.
                </h2>
                <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
                  Importez votre fichier GEDCOM exporté depuis Heredis ou tout autre logiciel pour visualiser votre arbre avec une fluidité inégalée.
                </p>
              </div>

              <div className="w-full relative group">
                <input
                  type="file"
                  accept=".ged,.gedcom"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="p-16 border-2 border-dashed border-slate-700 rounded-[2.5rem] bg-slate-900/50 hover:bg-slate-900 hover:border-blue-500/50 transition-all duration-500 flex flex-col items-center group-hover:shadow-[0_0_50px_-12px_rgba(59,130,246,0.3)]">
                  <div className="p-6 rounded-full bg-slate-800 mb-6 group-hover:scale-110 transition-transform duration-500">
                    <Upload className="text-slate-400 group-hover:text-blue-400 Transition-colors" size={32} />
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-semibold mb-2">Cliquez ou déposez votre fichier .ged</p>
                    <p className="text-slate-500">Compatible avec Heredis, Ancestry, MyHeritage...</p>
                  </div>
                </div>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 flex items-center gap-3"
                >
                  <Info size={20} />
                  <p className="text-sm font-medium">{error}</p>
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 w-full">
                {[
                  { title: "Navigation Fluide", desc: "Zoomez et déplacez-vous sans limite dans votre arbre.", icon: Search },
                  { title: "Focus Interactif", desc: "Cliquez sur n'importe qui pour recentrer l'arbre sur sa lignée.", icon: ChevronRight },
                  { title: "Design Premium", desc: "Une interface sombre et moderne conçue pour la clarté.", icon: FileText },
                ].map((feature, idx) => (
                  <div key={idx} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors">
                    <feature.icon className="text-blue-400 mb-4" size={24} />
                    <h3 className="font-bold mb-2">{feature.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="tree"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="h-full flex flex-col gap-6"
            >
              <div className="flex-1 min-h-0">
                <GenealogyTree data={data} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-800/50 mt-12 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-slate-500 text-sm">
          <p>© 2025 GénéaFlow. Conçu par Antigravity.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-blue-400 transition-colors">Confidentialité</a>
            <a href="#" className="hover:text-blue-400 transition-colors">Documentation</a>
            <a href="#" className="hover:text-blue-400 transition-colors">Aide</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
