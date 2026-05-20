"use client";
import { useState, useRef, useCallback } from "react";

const API_URL = "https://autoinspect-api.onrender.com";
interface Defaut {
  type: string;
  localisation: string;
  severite: "mineur" | "modere" | "grave";
  description: string;
  cout_reparation_min: number;
  cout_reparation_max: number;
  photo_source?: string;
}

interface InspectionResult {
  score_global: number;
  vehicule: { marque: string; modele: string; couleur: string; type: string };
  defauts: Defaut[];
  nb_defauts: number;
  nb_graves: number;
  nb_moderes: number;
  nb_mineurs: number;
  cout_reparation_min: number;
  cout_reparation_max: number;
  recommandations: string[];
  photos_analysees: number;
  erreurs?: string[];
}

const SeverityBadge = ({ severite }: { severite: string }) => {
  const styles: Record<string, string> = {
    grave: "bg-red-100 text-red-700 border border-red-200",
    modere: "bg-amber-100 text-amber-700 border border-amber-200",
    mineur: "bg-blue-100 text-blue-700 border border-blue-200",
  };
  return (
    <span className={"text-xs font-semibold px-2 py-0.5 rounded-full " + (styles[severite] || styles.mineur)}>
      {severite.charAt(0).toUpperCase() + severite.slice(1)}
    </span>
  );
};

export default function AutoInspectPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles).filter((f) => f.type.startsWith("image/"));
    if (arr.length === 0) return;
    setFiles((prev) => [...prev, ...arr].slice(0, 10));
    arr.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews((prev) => [...prev, e.target?.result as string].slice(0, 10));
      reader.readAsDataURL(f);
    });
  }, []);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const startInspection = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    try {
      const response = await fetch(API_URL + "/inspect", { method: "POST", body: formData });
      if (!response.ok) { const err = await response.json(); throw new Error(err.detail || "Erreur serveur"); }
      setResult(await response.json());
    } catch (err: unknown) {
      setError("Erreur : " + (err instanceof Error ? err.message : "inconnue"));
    } finally { setLoading(false); }
  };

  const reset = () => { setFiles([]); setPreviews([]); setResult(null); setError(null); };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">AI</span>
            </div>
            <span className="font-bold text-slate-900">AutoInspect <span className="text-blue-600">IA</span></span>
          </div>
          <span className="text-xs text-slate-400 bg-slate-50 px-3 py-1 rounded-full border">Propulsé par Gemini Vision</span>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        {!result ? (
          <>
            <div className="text-center space-y-3">
              <h1 className="text-4xl font-black text-slate-900">Inspection automobile <span className="text-blue-600">par IA</span></h1>
              <p className="text-slate-500 max-w-lg mx-auto">Uploadez jusqu'à 10 photos. L'IA détecte bosses, rayures, jantes abîmées, coulures, fitment et bien plus.</p>
            </div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className={"border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all " + (dragOver ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-white hover:border-blue-300")}
            >
              <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <p className="font-semibold text-slate-700">Glissez vos photos ici ou cliquez</p>
              <p className="text-sm text-slate-400 mt-1">JPG, PNG, WEBP — Max 20MB — 10 photos max</p>
            </div>
            {previews.length > 0 && (
              <div className="grid grid-cols-5 gap-3">
                {previews.map((src, i) => (
                  <div key={i} className="relative group">
                    <img src={src} alt="" className="w-full aspect-square object-cover rounded-xl border border-slate-200" />
                    <button onClick={(e) => { e.stopPropagation(); removeFile(i); }} className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">×</button>
                  </div>
                ))}
              </div>
            )}
            {error && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{error}</div>}
            <button onClick={startInspection} disabled={files.length === 0 || loading}
              className={"w-full py-4 rounded-xl text-base font-semibold text-white transition-all flex items-center justify-center gap-3 " + (files.length === 0 || loading ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200")}>
              {loading ? "Analyse IA en cours..." : "Lancer l'inspection IA — " + files.length + " photo(s)"}
            </button>
          </>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Rapport d'inspection</h2>
                <p className="text-sm text-slate-400 mt-0.5">{result.vehicule?.marque} {result.vehicule?.modele} · {result.vehicule?.couleur} · {result.photos_analysees} photo(s)</p>
              </div>
              <button onClick={reset} className="text-sm text-blue-600 border border-blue-200 px-4 py-2 rounded-lg hover:bg-blue-50">Nouvelle inspection</button>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-red-50 rounded-xl p-4 text-center"><p className="text-3xl font-black text-red-600">{result.nb_graves}</p><p className="text-xs text-red-400 mt-1">Graves</p></div>
              <div className="bg-amber-50 rounded-xl p-4 text-center"><p className="text-3xl font-black text-amber-600">{result.nb_moderes}</p><p className="text-xs text-amber-400 mt-1">Modérés</p></div>
              <div className="bg-blue-50 rounded-xl p-4 text-center"><p className="text-3xl font-black text-blue-600">{result.nb_mineurs}</p><p className="text-xs text-blue-400 mt-1">Mineurs</p></div>
            </div>
            <div className="bg-white rounded-2xl border p-4 flex justify-between text-sm">
              <span className="text-slate-500">Score global</span><span className="font-bold text-slate-800">{result.score_global}/100</span>
            </div>
            <div className="bg-white rounded-2xl border p-4 flex justify-between text-sm">
              <span className="text-slate-500">Estimation réparations</span><span className="font-bold text-red-600">{result.cout_reparation_min}€ – {result.cout_reparation_max}€</span>
            </div>
            {result.defauts.length > 0 ? (
              <div className="bg-white rounded-2xl border overflow-hidden">
                <div className="px-5 py-4 border-b"><h3 className="font-semibold text-slate-800">Défauts détectés ({result.nb_defauts})</h3></div>
                <div className="divide-y">
                  {result.defauts.map((d, i) => (
                    <div key={i} className="px-5 py-4 flex items-start gap-4 hover:bg-slate-50">
                      <SeverityBadge severite={d.severite} />
                      <div className="flex-1">
                        <p className="font-semibold text-slate-800 text-sm">{d.type} · <span className="font-normal text-slate-400">{d.localisation}</span></p>
                        <p className="text-sm text-slate-500 mt-0.5">{d.description}</p>
                      </div>
                      <p className="text-sm font-semibold text-slate-700 shrink-0">{d.cout_reparation_min}€ – {d.cout_reparation_max}€</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 text-center">
                <p className="text-emerald-700 font-semibold">Aucun défaut détecté — Excellent état !</p>
              </div>
            )}
            {result.recommandations.length > 0 && (
              <div className="bg-white rounded-2xl border overflow-hidden">
                <div className="px-5 py-4 border-b"><h3 className="font-semibold text-slate-800">Recommandations</h3></div>
                <div className="px-5 py-4 space-y-2">
                  {result.recommandations.map((r, i) => <p key={i} className="text-sm text-slate-600">→ {r}</p>)}
                </div>
              </div>
            )}
            <button onClick={reset} className="w-full py-4 rounded-xl text-base font-semibold text-blue-600 border-2 border-blue-200 hover:bg-blue-50">Inspecter un autre véhicule</button>
          </div>
        )}
      </main>
    </div>
  );
}
