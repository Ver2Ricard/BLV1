import { useState, useMemo, useCallback, useEffect, useRef } from "react";

const T = {
  bg: "#F5F5F7", surface: "#FFFFFF", surfaceAlt: "#F5F5F7", surfaceHover: "#F0F0F2",
  border: "#E5E5EA", borderFocus: "#0071E3",
  text: "#1D1D1F", textSub: "#6E6E73", textMuted: "#AEAEB2",
  accent: "#0071E3", danger: "#FF3B30", dangerLight: "#FFF1F0", successLight: "#F0FFF4",
  font: "'Inter', system-ui, -apple-system, sans-serif",
  radius: "8px", radiusLg: "12px", radiusFull: "999px", touch: "44px",
};

// ── STATUTS ───────────────────────────────────────────────────
// archive: true → exclu du dashboard, visible dans fiche + recherche
const STATUTS = {
  attente_devis: { label: "Attente devis", color: "#6E6E73", bg: "#F5F5F7", dot: "#AEAEB2", archive: false },
  devis_valide:  { label: "Devis validé",  color: "#0071E3", bg: "#EBF4FF", dot: "#0071E3", archive: false },
  en_test:       { label: "En test",       color: "#BF5AF2", bg: "#F5EEFF", dot: "#BF5AF2", archive: false },
  pret:          { label: "Prête",         color: "#25863A", bg: "#F0FFF4", dot: "#34C759", archive: false },
  sortie:        { label: "Sortie",        color: "#AEAEB2", bg: "#F5F5F7", dot: "#C7C7CC", archive: true  },
};

// Statuts actifs (dashboard)
const STATUTS_ACTIFS = Object.entries(STATUTS).filter(([, s]) => !s.archive).map(([k]) => k);
// Tous statuts (fiche + recherche)
const STATUTS_OPTIONS = Object.entries(STATUTS).map(([value, s]) => ({ value, label: s.label }));

// ── DONNÉES ───────────────────────────────────────────────────
const MOCK = [
  { id: "D-2025-001", dateDepot: "2025-03-10", statut: "en_test",      derniereAction: "Mouvement nettoyé, réglage en cours",        client: { nom: "Dupont",   prenom: "Jean",   tel: "06 12 34 56 78", email: "jean.dupont@mail.com", adresse: "12 rue des Lilas, 75011 Paris" }, montre: { marque: "Omega",     modele: "Seamaster",         reference: "210.30.42", description: "Révision complète, étanchéité à vérifier"               }, devis: 380,  acompte: 100, notes: "Client pressé.", photos: 2 },
  { id: "D-2025-002", dateDepot: "2025-03-15", statut: "pret",          derniereAction: "Terminée le 25 mars, relance client envoyée", client: { nom: "Martin",   prenom: "Sophie", tel: "07 98 76 54 32", email: "s.martin@mail.com",    adresse: "3 avenue Foch, 69006 Lyon"    }, montre: { marque: "Rolex",     modele: "Datejust 36",       reference: "126234",    description: "Remontage complet, nettoyage cadran"                     }, devis: 520,  acompte: 200, notes: "Prête.",       photos: 1 },
  { id: "D-2025-003", dateDepot: "2025-03-20", statut: "devis_valide",  derniereAction: "Devis 180 € accepté le 22/03",               client: { nom: "Bernard",  prenom: "Paul",   tel: "06 55 44 33 22", email: "p.bernard@mail.com",   adresse: ""                             }, montre: { marque: "Longines", modele: "Master Collection", reference: "L2.628",    description: "Aiguille des secondes cassée, remontoir abîmé"           }, devis: 180,  acompte: 0,   notes: "",            photos: 0 },
  { id: "D-2025-004", dateDepot: "2025-03-25", statut: "attente_devis", derniereAction: "Diagnostic en cours",                        client: { nom: "Leroy",    prenom: "Camille",tel: "06 11 22 33 44", email: "",                     adresse: ""                             }, montre: { marque: "Seiko",    modele: "Prospex Diver",     reference: "SRPE55K1",  description: "Révision 5 ans, vérification étanchéité"                }, devis: null, acompte: 0,   notes: "",            photos: 1 },
  { id: "D-2025-005", dateDepot: "2025-02-10", statut: "sortie",        derniereAction: "Rendue au client le 28/02",                  client: { nom: "Moreau",   prenom: "Luc",    tel: "06 77 88 99 00", email: "luc.moreau@mail.com",  adresse: "5 bd Haussmann, 75009 Paris"  }, montre: { marque: "Breitling",modele: "Navitimer",         reference: "AB0127",    description: "Couronne remplacée"                                      }, devis: 290,  acompte: 290, notes: "Réglé.",       photos: 0 },
];

const fmt = {
  date:    d => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }),
  dateLong:d => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  euros:   n => n != null ? `${n} €` : "—",
};

const KEY = "atelier_v5";
const load = () => { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch {} localStorage.setItem(KEY, JSON.stringify(MOCK)); return MOCK; };
const save = d => localStorage.setItem(KEY, JSON.stringify(d));
const mkId = depots => { const y = new Date().getFullYear(); const max = Math.max(0, ...depots.map(d => parseInt(d.id.split("-")[2]) || 0)); return `D-${y}-${String(max+1).padStart(3,"0")}`; };

function useDepots() {
  const [depots, setDepots] = useState(load);
  const upd = useCallback(fn => setDepots(p => { const n = fn(p); save(n); return n; }), []);
  const creer    = useCallback(data => { let id; upd(p => { id = mkId(p); return [{ id, dateDepot: new Date().toISOString().split("T")[0], statut: "attente_devis", photos: 0, derniereAction: "", ...data, devis: data.devis ? Number(data.devis) : null, acompte: data.acompte ? Number(data.acompte) : 0 }, ...p]; }); return id; }, [upd]);
  const modifier  = useCallback((id, c) => upd(p => p.map(d => d.id !== id ? d : { ...d, ...c, devis: c.devis !== undefined ? (c.devis ? Number(c.devis) : null) : d.devis, acompte: c.acompte !== undefined ? Number(c.acompte) : d.acompte })), [upd]);
  const modClient = useCallback((id, cc) => upd(p => p.map(d => d.id !== id ? d : { ...d, client: { ...d.client, ...cc } })), [upd]);
  const suppr     = useCallback(id => upd(p => p.filter(d => d.id !== id)), [upd]);
  return { depots, creer, modifier, modClient, suppr };
}

// ── UI ────────────────────────────────────────────────────────
const Badge = ({ statut }) => {
  const s = STATUTS[statut] ?? { label: statut, color: T.textSub, bg: T.surfaceAlt, dot: T.textMuted };
  return <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 8px", borderRadius:T.radiusFull, fontSize:11, fontWeight:600, color:s.color, background:s.bg, whiteSpace:"nowrap" }}><span style={{ width:5, height:5, borderRadius:"50%", background:s.dot, flexShrink:0, display:"block" }} />{s.label}</span>;
};

const Btn = ({ children, onClick, variant="primary", size="md", full, disabled, style:sx={} }) => {
  const sz = { sm:{padding:"6px 12px",fontSize:13,minHeight:32}, md:{padding:"10px 16px",fontSize:15,minHeight:T.touch}, lg:{padding:"13px 22px",fontSize:15,minHeight:T.touch} };
  const vr = { primary:{background:T.accent,color:"#FFF",border:"none"}, ghost:{background:T.surfaceAlt,color:T.text,border:"none"}, danger:{background:T.dangerLight,color:T.danger,border:"none"}, success:{background:T.successLight,color:"#1A7A30",border:"none"} };
  return <button onClick={onClick} disabled={disabled} style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", gap:6, fontFamily:T.font, fontWeight:500, cursor:disabled?"not-allowed":"pointer", opacity:disabled?0.4:1, border:"none", outline:"none", width:full?"100%":"auto", boxSizing:"border-box", borderRadius:T.radius, ...sz[size], ...vr[variant], ...sx }}>{children}</button>;
};

const Input = ({ label, value, onChange, placeholder, type="text", readOnly }) => {
  const [f,setF] = useState(false);
  return <div style={{ display:"flex", flexDirection:"column", gap:5 }}>{label && <label style={{ fontSize:12, fontWeight:500, color:T.textSub, fontFamily:T.font }}>{label}</label>}<input type={type} value={value} onChange={onChange} placeholder={placeholder} readOnly={readOnly} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{ padding:"10px 12px", border:`1px solid ${f?T.borderFocus:T.border}`, borderRadius:T.radius, fontSize:15, fontFamily:T.font, color:T.text, background:readOnly?T.surfaceAlt:T.surface, outline:"none", boxSizing:"border-box", width:"100%", minHeight:T.touch, transition:"border-color 0.15s" }} /></div>;
};

const Textarea = ({ label, value, onChange, placeholder, rows=3 }) => {
  const [f,setF] = useState(false);
  return <div style={{ display:"flex", flexDirection:"column", gap:5 }}>{label && <label style={{ fontSize:12, fontWeight:500, color:T.textSub, fontFamily:T.font }}>{label}</label>}<textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{ padding:"10px 12px", border:`1px solid ${f?T.borderFocus:T.border}`, borderRadius:T.radius, fontSize:15, fontFamily:T.font, color:T.text, background:T.surface, outline:"none", boxSizing:"border-box", width:"100%", resize:"vertical", lineHeight:1.6, transition:"border-color 0.15s" }} /></div>;
};

const SelectField = ({ label, value, onChange, options }) =>
  <div style={{ display:"flex", flexDirection:"column", gap:5 }}>{label && <label style={{ fontSize:12, fontWeight:500, color:T.textSub, fontFamily:T.font }}>{label}</label>}<select value={value} onChange={onChange} style={{ padding:"10px 12px", border:`1px solid ${T.border}`, borderRadius:T.radius, fontSize:15, fontFamily:T.font, color:T.text, background:T.surface, outline:"none", boxSizing:"border-box", width:"100%", minHeight:T.touch, cursor:"pointer" }}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;

const Card = ({ children, onClick, style:sx={} }) => {
  const c = typeof onClick==="function";
  return <div onClick={onClick} onMouseEnter={e=>{if(c)e.currentTarget.style.background=T.surfaceHover;}} onMouseLeave={e=>{if(c)e.currentTarget.style.background=T.surface;}} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.radiusLg, padding:"16px 18px", cursor:c?"pointer":"default", transition:"background 0.12s", ...sx }}>{children}</div>;
};

const Sep = ({margin="16px 0"}) => <div style={{ height:1, background:T.border, margin }} />;

const SectionTitle = ({children, icon}) =>
  <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:14 }}>{icon && <span style={{ fontSize:14 }}>{icon}</span>}<h3 style={{ margin:0, fontSize:13, fontWeight:600, color:T.textSub, fontFamily:T.font, textTransform:"uppercase", letterSpacing:"0.04em" }}>{children}</h3></div>;

const PageHeader = ({title, subtitle, onBack, actions}) =>
  <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"14px 20px", position:"sticky", top:0, zIndex:50 }}>
    <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:actions?12:0 }}>
      {onBack && <Btn variant="ghost" size="sm" onClick={onBack} style={{ padding:"6px 12px", fontSize:14 }}>← Retour</Btn>}
      <div style={{ flex:1, minWidth:0 }}><h2 style={{ margin:0, fontSize:18, fontWeight:600, color:T.text, fontFamily:T.font, letterSpacing:"-0.02em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{title}</h2>{subtitle && <div style={{ fontSize:12, color:T.textMuted, marginTop:2, fontFamily:T.font }}>{subtitle}</div>}</div>
    </div>
    {actions && <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>{actions}</div>}
  </div>;

const InfoRow = ({label, value, highlight}) =>
  <div style={{ display:"flex", flexDirection:"column", gap:3 }}><div style={{ fontSize:11, fontWeight:500, color:T.textMuted, fontFamily:T.font }}>{label}</div><div style={{ fontSize:highlight?16:15, fontWeight:highlight?600:400, color:T.text, fontFamily:T.font }}>{value||<span style={{ color:T.textMuted }}>—</span>}</div></div>;

const Grid2 = ({children, style:sx={}}) =>
  <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))", gap:16, ...sx }}>{children}</div>;

// ── QR CODE (canvas natif + qrcode-generator via CDN) ─────────
function QRCanvas({ value, size=110 }) {
  const ref = useRef(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        if (!window.qrcode) {
          await new Promise((res, rej) => {
            const s = document.createElement("script");
            s.src = "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js";
            s.onload = res; s.onerror = rej;
            document.head.appendChild(s);
          });
        }
        if (cancelled) return;
        const canvas = ref.current;
        if (!canvas) return;
        const qr = window.qrcode(0, "M");
        qr.addData(value);
        qr.make();
        const mc = qr.getModuleCount();
        const cell = Math.floor(size / mc);
        const actual = cell * mc;
        canvas.width = actual; canvas.height = actual;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFF"; ctx.fillRect(0, 0, actual, actual);
        ctx.fillStyle = "#000";
        for (let r = 0; r < mc; r++)
          for (let c = 0; c < mc; c++)
            if (qr.isDark(r, c)) ctx.fillRect(c*cell, r*cell, cell, cell);
      } catch { if (!cancelled) setError(true); }
    };
    render();
    return () => { cancelled = true; };
  }, [value, size]);

  if (error) return <div style={{ width:size, height:size, border:"1px dashed #CCC", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, color:"#999", textAlign:"center", fontFamily:"monospace", padding:4 }}>{value.split("/").pop()}</div>;
  return <canvas ref={ref} style={{ display:"block", imageRendering:"pixelated" }} />;
}

// ── BOTTOM NAV ────────────────────────────────────────────────
const BottomNav = ({ page, navigate, nbPrets }) => {
  const items = [{ id:"dashboard", label:"Atelier", icon:"⌚" }, { id:"nouveau", label:"Nouveau", icon:"＋" }, { id:"recherche", label:"Recherche", icon:"↗" }];
  return <nav style={{ position:"fixed", bottom:0, left:0, right:0, zIndex:200, background:"rgba(255,255,255,0.92)", backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)", borderTop:`1px solid ${T.border}`, display:"flex", maxWidth:680, margin:"0 auto" }}>
    {items.map(item => { const active = page===item.id; return <button key={item.id} onClick={()=>navigate(item.id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2, padding:"10px 0 8px", border:"none", background:"none", cursor:"pointer", fontFamily:T.font, color:active?T.accent:T.textMuted, position:"relative" }}>
      {item.id==="dashboard" && nbPrets>0 && <span style={{ position:"absolute", top:7, right:"calc(50% - 16px)", background:"#25863A", color:"#FFF", borderRadius:T.radiusFull, fontSize:10, fontWeight:700, padding:"1px 5px", minWidth:16, textAlign:"center", lineHeight:"16px" }}>{nbPrets}</span>}
      {active && <div style={{ position:"absolute", top:0, left:"28%", right:"28%", height:2, background:T.accent, borderRadius:"0 0 2px 2px" }} />}
      <span style={{ fontSize:20, lineHeight:1 }}>{item.icon}</span>
      <span style={{ fontSize:10, fontWeight:active?600:400 }}>{item.label}</span>
    </button>; })}
  </nav>;
};

// ── DASHBOARD (statuts actifs seulement) ──────────────────────
const CarteStatut = ({ statut, count, actif, onClick }) => {
  const s = STATUTS[statut]; const isActive = actif===statut;
  return <button onClick={onClick} style={{ flex:1, minWidth:0, display:"flex", flexDirection:"column", alignItems:"flex-start", gap:8, padding:"14px 12px", background:isActive?s.bg:T.surface, border:`1px solid ${isActive?s.dot+"80":T.border}`, borderRadius:T.radiusLg, cursor:"pointer", fontFamily:T.font, textAlign:"left", transition:"all 0.12s" }}>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", width:"100%" }}><span style={{ width:8, height:8, borderRadius:"50%", background:s.dot, flexShrink:0, display:"block" }} /><span style={{ fontSize:24, fontWeight:700, letterSpacing:"-0.03em", lineHeight:1, color:isActive?s.color:count>0?T.text:T.textMuted }}>{count}</span></div>
    <span style={{ fontSize:11, fontWeight:500, color:isActive?s.color:T.textSub, letterSpacing:"0.01em", lineHeight:1.3 }}>{s.label}</span>
  </button>;
};

const LigneDepot = ({ depot, navigate }) => {
  const [h,setH] = useState(false); const s = STATUTS[depot.statut];
  return <div onClick={()=>navigate("ficheDepot",{depotId:depot.id})} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{ display:"grid", gridTemplateColumns:"3px 1fr auto", background:h?T.surfaceHover:T.surface, border:`1px solid ${h?T.textMuted+"50":T.border}`, borderRadius:T.radiusLg, cursor:"pointer", overflow:"hidden", transition:"all 0.12s" }}>
    <div style={{ background:s?.dot??T.border }} />
    <div style={{ padding:"13px 15px", minWidth:0, display:"flex", flexDirection:"column", gap:4 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}><span style={{ fontSize:11, fontWeight:600, color:T.textSub, fontFamily:"ui-monospace,monospace", letterSpacing:"0.03em" }}>{depot.id}</span><span style={{ fontSize:11, color:T.textMuted }}>{fmt.date(depot.dateDepot)}</span><Badge statut={depot.statut} /></div>
      <div style={{ fontSize:15, fontWeight:600, color:T.text, letterSpacing:"-0.01em" }}>{depot.client.prenom} {depot.client.nom}<span style={{ fontSize:13, fontWeight:400, color:T.textSub, marginLeft:8 }}>{depot.client.tel}</span></div>
      <div style={{ fontSize:13, color:T.textSub }}><span style={{ fontWeight:500, color:T.text }}>{depot.montre.marque} {depot.montre.modele}</span>{depot.montre.reference && <span style={{ color:T.textMuted, marginLeft:6 }}>· {depot.montre.reference}</span>}</div>
      <div style={{ fontSize:13, color:T.textMuted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{depot.montre.description}</div>
      {depot.derniereAction && <div style={{ fontSize:12, color:T.textMuted, fontStyle:"italic", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", paddingTop:1 }}>↳ {depot.derniereAction}</div>}
    </div>
    <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", justifyContent:"center", padding:"13px 14px 13px 6px", gap:4, flexShrink:0 }}>{depot.devis && <span style={{ fontSize:14, fontWeight:600, color:T.text, whiteSpace:"nowrap" }}>{depot.devis} €</span>}<span style={{ fontSize:18, color:T.textMuted, lineHeight:1 }}>›</span></div>
  </div>;
};

const Dashboard = ({ depots, navigate }) => {
  const [filtre, setFiltre] = useState(null);
  // Exclure les dossiers archivés (statut "sortie") du dashboard
  const actifs = useMemo(() => depots.filter(d => !STATUTS[d.statut]?.archive), [depots]);
  const counts = useMemo(() => STATUTS_ACTIFS.reduce((a,k) => { a[k]=actifs.filter(d=>d.statut===k).length; return a; }, {}), [actifs]);
  const liste = useMemo(() => filtre ? actifs.filter(d=>d.statut===filtre) : actifs, [actifs, filtre]);

  return <div style={{ minHeight:"100vh", background:T.bg }}>
    <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"16px 20px 14px", position:"sticky", top:0, zIndex:50 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
        <div><div style={{ fontSize:20, fontWeight:700, color:T.text, letterSpacing:"-0.02em", fontFamily:T.font }}>Horlogerie BL</div><div style={{ fontSize:12, color:T.textMuted, marginTop:2, fontFamily:T.font }}>38 Rue du Départ · Enghien-les-Bains</div></div>
        <div style={{ textAlign:"right", paddingTop:2 }}><div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font }}>{new Date().toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})}</div><div style={{ fontSize:11, color:T.textMuted, marginTop:1, fontFamily:T.font }}>{actifs.length} dossier{actifs.length!==1?"s":""} en atelier</div></div>
      </div>
      <div style={{ display:"flex", gap:6 }}>{STATUTS_ACTIFS.map(s=><CarteStatut key={s} statut={s} count={counts[s]} actif={filtre} onClick={()=>setFiltre(p=>p===s?null:s)} />)}</div>
    </div>
    {filtre && <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 20px", background:STATUTS[filtre].bg, borderBottom:`1px solid ${STATUTS[filtre].dot}30` }}><span style={{ fontSize:13, fontWeight:500, color:STATUTS[filtre].color, fontFamily:T.font }}>{STATUTS[filtre].label} · {liste.length} dossier{liste.length!==1?"s":""}</span><button onClick={()=>setFiltre(null)} style={{ fontSize:12, color:STATUTS[filtre].color, background:"none", border:"none", cursor:"pointer", fontFamily:T.font, fontWeight:500 }}>Voir tout</button></div>}
    <div style={{ padding:"12px 16px 100px", display:"flex", flexDirection:"column", gap:7 }}>
      {!filtre && liste.length>0 && <div style={{ fontSize:12, color:T.textMuted, padding:"2px 2px 4px", fontFamily:T.font }}>Tous les dossiers en atelier</div>}
      {liste.length===0 && <div style={{ textAlign:"center", padding:"60px 20px", color:T.textMuted, fontFamily:T.font }}><div style={{ fontSize:36, marginBottom:10 }}>📂</div><div style={{ fontSize:15, fontWeight:500, color:T.textSub }}>{filtre?`Aucun dossier "${STATUTS[filtre].label}"` :"Aucun dossier en atelier"}</div></div>}
      {liste.map(d=><LigneDepot key={d.id} depot={d} navigate={navigate} />)}
    </div>
  </div>;
};

// ── FICHE CLIENT ──────────────────────────────────────────────
const FicheClient = ({ depot, depots, navigate, modClient }) => {
  const [edit,setEdit] = useState(false);
  const [form,setForm] = useState({...depot.client});
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));
  const modifie = JSON.stringify(form)!==JSON.stringify(depot.client);
  const hist = depots.filter(d=>d.client.nom.toLowerCase()===depot.client.nom.toLowerCase());
  return <div>
    <PageHeader title={`${depot.client.prenom} ${depot.client.nom}`} subtitle="Fiche client" onBack={()=>navigate("ficheDepot",{depotId:depot.id})}
      actions={edit
        ? [<Btn key="a" variant="ghost" size="sm" onClick={()=>{setForm({...depot.client});setEdit(false);}}>Annuler</Btn>,<Btn key="s" variant="success" size="sm" disabled={!modifie} onClick={()=>{modClient(depot.id,form);setEdit(false);}}>✓ Enregistrer</Btn>]
        : [<Btn key="e" variant="ghost" size="sm" onClick={()=>setEdit(true)}>✏️ Modifier</Btn>]} />
    <div style={{ padding:"20px 20px 100px", display:"flex", flexDirection:"column", gap:16 }}>
      <Card>
        <SectionTitle icon="👤">Coordonnées</SectionTitle>
        {edit ? <div style={{ display:"flex", flexDirection:"column", gap:14 }}><Grid2><Input label="Prénom" value={form.prenom} onChange={set("prenom")} /><Input label="Nom" value={form.nom} onChange={set("nom")} /></Grid2><Input label="Téléphone" value={form.tel} onChange={set("tel")} type="tel" /><Input label="Email" value={form.email} onChange={set("email")} type="email" /><Input label="Adresse" value={form.adresse} onChange={set("adresse")} /></div>
        : <div style={{ display:"flex", flexDirection:"column", gap:14 }}><Grid2><InfoRow label="Prénom" value={form.prenom} /><InfoRow label="Nom" value={form.nom} /></Grid2><Grid2><InfoRow label="Téléphone" value={form.tel} /><InfoRow label="Email" value={form.email} /></Grid2><InfoRow label="Adresse" value={form.adresse} /></div>}
      </Card>
      {!edit && (form.tel||form.email) && <div style={{ display:"flex", gap:8 }}>{form.tel && <Btn variant="ghost" size="sm">📞 Appeler</Btn>}{form.email && <Btn variant="ghost" size="sm">✉️ Mail</Btn>}</div>}
      <Sep margin="4px 0" />
      <div>
        <SectionTitle icon="📋">Historique des dépôts ({hist.length})</SectionTitle>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {hist.map(d=><Card key={d.id} onClick={()=>navigate("ficheDepot",{depotId:d.id})} style={{ padding:"12px 14px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10 }}>
              <div><div style={{ fontSize:11, fontWeight:600, color:T.accent, fontFamily:"monospace" }}>{d.id}</div><div style={{ fontSize:14, fontWeight:600, color:T.text, fontFamily:T.font, marginTop:2 }}>{d.montre.marque} {d.montre.modele}</div><div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font }}>{fmt.date(d.dateDepot)} · {fmt.euros(d.devis)}</div></div>
              <Badge statut={d.statut} />
            </div>
          </Card>)}
        </div>
      </div>
      <Btn variant="primary" full onClick={()=>navigate("nouveau")}>+ Nouveau dépôt pour ce client</Btn>
    </div>
  </div>;
};

// ── FICHE DÉPÔT ───────────────────────────────────────────────
const FicheDepot = ({ depot, navigate, modifier, suppr }) => {
  const [statut,setStatut]   = useState(depot.statut);
  const [notes,setNotes]     = useState(depot.notes??"");
  const [action,setAction]   = useState(depot.derniereAction??"");
  const [devis,setDevis]     = useState(depot.devis!=null?String(depot.devis):"");
  const [acompte,setAcompte] = useState(depot.acompte!=null?String(depot.acompte):"");
  const [del,setDel]         = useState(false);
  const modifie = statut!==depot.statut||notes!==(depot.notes??"")||action!==(depot.derniereAction??"")||devis!==(depot.devis!=null?String(depot.devis):"")||acompte!==(depot.acompte!=null?String(depot.acompte):"");
  const reste = devis ? Number(devis)-(acompte?Number(acompte):0) : null;
  const estSortie = depot.statut==="sortie";

  return <div>
    <PageHeader title={depot.id} subtitle={`Déposé le ${fmt.date(depot.dateDepot)}`} onBack={()=>navigate("dashboard")}
      actions={[<Btn key="c" variant="ghost" size="sm" onClick={()=>navigate("ficheClient",{depotId:depot.id})}>👤 Client</Btn>,<Btn key="p" variant="ghost" size="sm" onClick={()=>navigate("impression",{depotId:depot.id})}>🖨️ Ticket</Btn>]} />
    <div style={{ padding:"20px 20px 100px", display:"flex", flexDirection:"column", gap:16 }}>
      {/* Bandeau "Sortie" si applicable */}
      {estSortie && <div style={{ padding:"10px 14px", background:"#F5F5F7", borderRadius:T.radius, border:`1px solid ${T.border}`, fontFamily:T.font, fontSize:13, color:T.textSub }}>✓ Ce dossier est archivé — la montre a été rendue au client.</div>}

      <Card><SectionTitle icon="📊">Statut</SectionTitle><SelectField label="Statut actuel" value={statut} onChange={e=>setStatut(e.target.value)} options={STATUTS_OPTIONS} /><div style={{ marginTop:10 }}><Badge statut={statut} /></div></Card>
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}><SectionTitle icon="👤">Client</SectionTitle><Btn variant="ghost" size="sm" onClick={()=>navigate("ficheClient",{depotId:depot.id})}>Voir →</Btn></div>
        <Grid2><InfoRow label="Nom" value={`${depot.client.prenom} ${depot.client.nom}`} highlight /><InfoRow label="Téléphone" value={depot.client.tel} /></Grid2>
        <div style={{ marginTop:12 }}><InfoRow label="Email" value={depot.client.email} /></div>
      </Card>
      <Card>
        <SectionTitle icon="⌚">La montre</SectionTitle>
        <Grid2><InfoRow label="Marque" value={depot.montre.marque} highlight /><InfoRow label="Modèle" value={depot.montre.modele} highlight /></Grid2>
        <div style={{ marginTop:12 }}><InfoRow label="Référence" value={depot.montre.reference} /></div>
        <div style={{ marginTop:12 }}><InfoRow label="Intervention" value={depot.montre.description} /></div>
        {depot.photos>0 && <div style={{ marginTop:14 }}><div style={{ fontSize:12, fontWeight:500, color:T.textMuted, marginBottom:8, fontFamily:T.font }}>Photos ({depot.photos}/3)</div><div style={{ display:"flex", gap:10 }}>{Array.from({length:depot.photos}).map((_,i)=><div key={i} style={{ width:64, height:64, background:T.surfaceAlt, borderRadius:T.radius, border:`1px solid ${T.border}`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontSize:20 }}>📷<div style={{ fontSize:10, color:T.textMuted, fontFamily:T.font, marginTop:2 }}>Photo {i+1}</div></div>)}</div></div>}
      </Card>
      <Card>
        <SectionTitle icon="💶">Devis & Paiement</SectionTitle>
        <Grid2><Input label="Devis estimé (€)" value={devis} onChange={e=>setDevis(e.target.value)} type="number" placeholder="0" /><Input label="Acompte (€)" value={acompte} onChange={e=>setAcompte(e.target.value)} type="number" placeholder="0" /></Grid2>
        {reste!=null && <div style={{ marginTop:14, padding:"12px 14px", background:reste>0?"#F0FFF4":T.surfaceAlt, borderRadius:T.radius, border:`1px solid ${reste>0?"#25863A":T.border}30` }}><div style={{ fontSize:11, fontWeight:600, color:reste>0?"#25863A":T.textMuted, textTransform:"uppercase", letterSpacing:"0.03em", fontFamily:T.font }}>Reste à percevoir</div><div style={{ fontSize:20, fontWeight:700, color:reste>0?"#25863A":T.textMuted, fontFamily:T.font, marginTop:4 }}>{fmt.euros(reste)}</div></div>}
      </Card>
      <Card><SectionTitle icon="↳">Dernière action (dashboard)</SectionTitle><Input value={action} onChange={e=>setAction(e.target.value)} placeholder="Ex : Mouvement nettoyé, réglage en cours..." /><div style={{ fontSize:11, color:T.textMuted, marginTop:6, fontFamily:T.font }}>Visible sur le tableau de bord (non affiché si statut Sortie)</div></Card>
      <Card><SectionTitle icon="📝">Notes internes</SectionTitle><Textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Observations, historique..." rows={4} /></Card>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        <Btn variant="primary" size="lg" full onClick={()=>modifier(depot.id,{statut,notes,derniereAction:action,devis,acompte})}>{modifie?"✓ Enregistrer les modifications":"✓ Enregistré"}</Btn>
        <Btn variant="ghost" size="md" full onClick={()=>navigate("impression",{depotId:depot.id})}>🖨️ Imprimer le ticket</Btn>
        {!del
          ? <Btn variant="danger" size="md" full onClick={()=>setDel(true)}>Supprimer ce dépôt</Btn>
          : <div style={{ background:T.dangerLight, border:`1px solid ${T.danger}20`, borderRadius:T.radius, padding:16 }}><div style={{ fontSize:14, fontWeight:600, color:T.danger, fontFamily:T.font, marginBottom:12 }}>Confirmer la suppression ?<br /><span style={{ fontWeight:400, fontSize:13 }}>Cette action est irréversible.</span></div><div style={{ display:"flex", gap:10 }}><Btn variant="ghost" size="md" onClick={()=>setDel(false)} style={{ flex:1 }}>Annuler</Btn><Btn variant="danger" size="md" onClick={()=>{suppr(depot.id);navigate("dashboard");}} style={{ flex:1 }}>Supprimer</Btn></div></div>}
      </div>
    </div>
  </div>;
};

// ── IMPRESSION + QR CODE ──────────────────────────────────────
const PCSS = `@media print { body > * { display:none !important; } #ticket { display:block !important; } @page { size:80mm auto; margin:0; } #ticket { width:80mm; padding:6mm 5mm; font-family:'Courier New',monospace; font-size:11pt; color:#000; background:#FFF; } #ticket * { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }`;
const injectP = () => { if (document.getElementById("ps")) return; const s=document.createElement("style"); s.id="ps"; s.textContent=PCSS; document.head.appendChild(s); };

const Impression = ({ depot, navigate }) => {
  const qrValue = `Dépôt ${depot.id} — ${depot.client.prenom} ${depot.client.nom} — ${depot.montre.marque} ${depot.montre.modele}`;
  const print = () => { injectP(); window.print(); };

  return <div>
    <PageHeader title="Ticket de dépôt" subtitle="Format thermique 80mm" onBack={()=>navigate("ficheDepot",{depotId:depot.id})} actions={[<Btn key="p" variant="primary" size="md" onClick={print}>🖨️ Imprimer</Btn>]} />
    <div style={{ padding:"20px 20px 100px", display:"flex", flexDirection:"column", alignItems:"center" }}>
      <div style={{ fontSize:13, color:T.textSub, fontFamily:T.font, marginBottom:16 }}>Aperçu du ticket</div>

      <div id="ticket" style={{ width:"100%", maxWidth:302, background:"#FFFEF9", border:`1px solid ${T.border}`, borderRadius:8, padding:"20px 16px", fontFamily:"'Courier New',monospace", fontSize:13, color:"#111" }}>

        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:14, borderBottom:"1px dashed #CCC", paddingBottom:14 }}>
          <div style={{ fontSize:15, fontWeight:700 }}>HORLOGERIE BL</div>
          <div style={{ fontSize:11, marginTop:4, color:"#555" }}>38 Rue du Départ — 95880 Enghien-les-Bains</div>
          <div style={{ fontSize:11, color:"#555" }}>06 67 64 78 48</div>
        </div>

        {/* N° */}
        <div style={{ textAlign:"center", marginBottom:12 }}>
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.1em" }}>REÇU DE DÉPÔT</div>
          <div style={{ fontSize:20, fontWeight:700, letterSpacing:"0.08em", marginTop:4 }}>{depot.id}</div>
          <div style={{ fontSize:11, color:"#555", marginTop:2 }}>{fmt.dateLong(depot.dateDepot)}</div>
        </div>

        {/* Client + Montre */}
        <div style={{ borderTop:"1px dashed #CCC", borderBottom:"1px dashed #CCC", padding:"10px 0", margin:"10px 0" }}>
          <div style={{ marginBottom:10 }}><div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>CLIENT</div><div style={{ fontSize:14, fontWeight:700 }}>{depot.client.prenom} {depot.client.nom}</div><div style={{ fontSize:11, color:"#555" }}>{depot.client.tel}</div>{depot.client.email && <div style={{ fontSize:11, color:"#555" }}>{depot.client.email}</div>}</div>
          <div><div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>MONTRE</div><div style={{ fontSize:14, fontWeight:700 }}>{depot.montre.marque} {depot.montre.modele}</div>{depot.montre.reference && <div style={{ fontSize:11, color:"#555" }}>Réf. {depot.montre.reference}</div>}</div>
        </div>

        {/* Intervention */}
        <div style={{ marginBottom:10 }}><div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>INTERVENTION</div><div style={{ fontSize:12, marginTop:3, lineHeight:1.5 }}>{depot.montre.description}</div></div>

        {/* Devis */}
        {depot.devis && <><div style={{ borderTop:"1px dashed #CCC", paddingTop:10, marginTop:10, display:"flex", justifyContent:"space-between" }}><span style={{ fontWeight:700 }}>DEVIS ESTIMÉ</span><span style={{ fontWeight:700 }}>{fmt.euros(depot.devis)}</span></div>{depot.acompte>0 && <div style={{ display:"flex", justifyContent:"space-between", marginTop:4, fontSize:12 }}><span>Acompte versé</span><span>{fmt.euros(depot.acompte)}</span></div>}</>}

        {/* Étanchéité */}
        <div style={{ borderTop:"1px dashed #CCC", marginTop:14, paddingTop:12 }}>
          <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:8 }}>Étanchéité :</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:"6px 14px", fontSize:11 }}>{["Non étanche","3 ATM","5 ATM","10 ATM"].map(l=><span key={l} style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ display:"inline-block", width:12, height:12, border:"1.5px solid #111", borderRadius:2, flexShrink:0 }} />{l}</span>)}</div>
        </div>

        {/* Sortie + signature */}
        <div style={{ borderTop:"1px dashed #CCC", marginTop:14, paddingTop:12 }}>
          <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12 }}>Sortie — Date et signature du client</div>
          {[0,1,2,3].map(i=><div key={i} style={{ borderBottom:"1px solid #CCC", marginBottom:12, height:20 }} />)}
        </div>

        {/* QR Code */}
        <div style={{ borderTop:"1px dashed #CCC", marginTop:14, paddingTop:14, display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
          <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:"#555" }}>
            Accès rapide à la fiche dépôt
          </div>
          <QRCanvas value={qrValue} size={112} />
          <div style={{ fontSize:9, color:"#999", textAlign:"center", letterSpacing:"0.05em", marginTop:2 }}>
            {depot.id}
          </div>
        </div>
      </div>

      {/* Info */}
      <div style={{ marginTop:16, padding:"12px 14px", background:T.surfaceAlt, borderRadius:T.radius, maxWidth:302, width:"100%" }}>
        <div style={{ fontSize:12, color:T.textSub, fontFamily:T.font, lineHeight:1.6 }}>
          <strong>QR code</strong> : scanner avec un téléphone pour identifier rapidement le dossier.<br />
          Format 80mm thermique sans marges.
        </div>
      </div>
      <div style={{ marginTop:14, width:"100%", maxWidth:302 }}><Btn variant="primary" size="lg" full onClick={print}>🖨️ Lancer l'impression</Btn></div>
    </div>
  </div>;
};

// ── RECHERCHE (tous statuts, y compris Sortie) ────────────────
const Recherche = ({ depots, navigate }) => {
  const [q,setQ] = useState("");
  const [f,setF] = useState("tous");
  const r = useMemo(()=>{ const s=q.toLowerCase().trim(); return depots.filter(d=>{ const m=!s||d.client.nom.toLowerCase().includes(s)||d.client.prenom.toLowerCase().includes(s)||d.client.tel.includes(s)||d.montre.marque.toLowerCase().includes(s)||d.montre.modele.toLowerCase().includes(s)||d.id.toLowerCase().includes(s); return m&&(f==="tous"||d.statut===f); }); }, [depots,q,f]);
  return <div>
    <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"16px 20px", position:"sticky", top:0, zIndex:50 }}>
      <h1 style={{ margin:"0 0 12px", fontSize:20, fontWeight:700, color:T.text, fontFamily:T.font, letterSpacing:"-0.02em" }}>Recherche</h1>
      <div style={{ position:"relative", marginBottom:10 }}>
        <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, pointerEvents:"none" }}>🔍</span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nom, téléphone, marque, n° dossier..."
          style={{ width:"100%", padding:"10px 36px 10px 38px", border:`1px solid ${T.border}`, borderRadius:T.radius, fontSize:15, fontFamily:T.font, color:T.text, background:T.surface, outline:"none", boxSizing:"border-box", minHeight:T.touch }}
          onFocus={e=>(e.target.style.borderColor=T.borderFocus)} onBlur={e=>(e.target.style.borderColor=T.border)} />
        {q && <button onClick={()=>setQ("")} style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:T.surfaceAlt, border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer", fontSize:12, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>}
      </div>
      <div style={{ display:"flex", gap:6, overflowX:"auto" }}>
        {[{value:"tous",label:"Tous"},...STATUTS_OPTIONS].map(s=><button key={s.value} onClick={()=>setF(s.value)} style={{ padding:"5px 12px", borderRadius:T.radiusFull, whiteSpace:"nowrap", border:`1px solid ${f===s.value?T.borderFocus:T.border}`, background:f===s.value?"#EBF4FF":T.surface, color:f===s.value?T.accent:T.textSub, fontWeight:f===s.value?600:400, fontSize:12, cursor:"pointer", fontFamily:T.font }}>{s.label}</button>)}
      </div>
    </div>
    <div style={{ padding:"12px 16px 100px", display:"flex", flexDirection:"column", gap:8 }}>
      <div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font, padding:"2px 2px 4px" }}>{r.length} résultat{r.length!==1?"s":""}{q&&` pour "${q}"`}</div>
      {r.length===0 && <div style={{ textAlign:"center", padding:"48px 20px", color:T.textMuted, fontFamily:T.font }}><div style={{ fontSize:36, marginBottom:10 }}>🔍</div><div style={{ fontSize:15, fontWeight:500, color:T.textSub }}>Aucun résultat</div></div>}
      {r.map(d=><Card key={d.id} onClick={()=>navigate("ficheDepot",{depotId:d.id})} style={{ padding:"12px 14px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:10 }}>
          <div style={{ flex:1, minWidth:0 }}><div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}><span style={{ fontSize:11, fontWeight:600, color:T.accent, fontFamily:"monospace" }}>{d.id}</span><Badge statut={d.statut} /></div><div style={{ fontSize:15, fontWeight:600, color:T.text, fontFamily:T.font }}>{d.client.prenom} {d.client.nom}</div><div style={{ fontSize:13, color:T.textSub, fontFamily:T.font, marginTop:2 }}>{d.montre.marque} · {d.montre.modele}</div><div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font, marginTop:2 }}>{d.client.tel}</div></div>
          <div style={{ textAlign:"right", flexShrink:0 }}><div style={{ fontSize:14, fontWeight:600, color:T.text, fontFamily:T.font }}>{fmt.euros(d.devis)}</div><div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font, marginTop:2 }}>{fmt.date(d.dateDepot)}</div></div>
        </div>
      </Card>)}
    </div>
  </div>;
};

// ── NOUVEAU DÉPÔT ─────────────────────────────────────────────
const STEPS = ["Client","Montre","Finaliser"];
const C0 = {prenom:"",nom:"",tel:"",email:"",adresse:""};
const M0 = {marque:"",modele:"",reference:"",description:"",devis:"",acompte:"",notes:""};

const SelectClients = ({ depots, onSelect }) => {
  const [q,setQ] = useState("");
  const clients = useMemo(()=>{ const v=new Map(); depots.forEach(d=>{ const k=`${d.client.nom}|${d.client.prenom}|${d.client.tel}`; if(!v.has(k))v.set(k,d.client); }); return Array.from(v.values()).sort((a,b)=>a.nom.localeCompare(b.nom)); }, [depots]);
  const r = useMemo(()=>{ const s=q.toLowerCase().trim(); return s?clients.filter(c=>c.nom.toLowerCase().includes(s)||c.prenom.toLowerCase().includes(s)||c.tel.includes(s)):clients; }, [clients,q]);
  return <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
    <div style={{ position:"relative" }}>
      <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:15, pointerEvents:"none" }}>🔍</span>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nom, prénom ou téléphone..." autoFocus style={{ width:"100%", padding:"10px 12px 10px 36px", border:`1px solid ${T.border}`, borderRadius:T.radius, fontSize:15, fontFamily:T.font, color:T.text, background:T.surface, outline:"none", boxSizing:"border-box", minHeight:T.touch }} onFocus={e=>(e.target.style.borderColor=T.borderFocus)} onBlur={e=>(e.target.style.borderColor=T.border)} />
      {q && <button onClick={()=>setQ("")} style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:T.surfaceAlt, border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer", fontSize:12 }}>✕</button>}
    </div>
    <div style={{ fontSize:12, color:T.textMuted, fontFamily:T.font }}>{r.length} client{r.length!==1?"s":""}</div>
    <div style={{ display:"flex", flexDirection:"column", gap:6, maxHeight:320, overflowY:"auto" }}>
      {r.length===0 && <div style={{ textAlign:"center", padding:24, color:T.textMuted, fontFamily:T.font, fontSize:14 }}>Aucun client trouvé</div>}
      {r.map((c,i)=><button key={i} onClick={()=>onSelect(c)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, padding:"11px 14px", background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.radius, cursor:"pointer", fontFamily:T.font, textAlign:"left", minHeight:T.touch }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T.borderFocus;e.currentTarget.style.background=T.surfaceAlt;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.surface;}}>
        <div><div style={{ fontSize:15, fontWeight:600, color:T.text }}>{c.prenom} {c.nom}</div><div style={{ fontSize:13, color:T.textSub, marginTop:1 }}>{c.tel}{c.email&&` · ${c.email}`}</div></div>
        <span style={{ fontSize:16, color:T.accent }}>→</span>
      </button>)}
    </div>
  </div>;
};

const NouveauDepot = ({ navigate, creer, depots }) => {
  const [step,setStep] = useState(1);
  const [mode,setMode] = useState(null);
  const [client,setClient] = useState(C0);
  const [montre,setMontre] = useState(M0);
  const setC = k => e => setClient(c=>({...c,[k]:e.target.value}));
  const setM = k => e => setMontre(m=>({...m,[k]:e.target.value}));
  const ok = () => {
    if(step===1){if(mode==="existant")return client.nom.trim()!=="";if(mode==="nouveau")return client.prenom.trim()&&client.nom.trim()&&client.tel.trim();return false;}
    if(step===2)return montre.marque.trim()&&montre.modele.trim()&&montre.description.trim();
    return true;
  };
  const handleCreer = () => { const id=creer({client:{nom:client.nom.trim(),prenom:client.prenom.trim(),tel:client.tel.trim(),email:client.email.trim(),adresse:client.adresse.trim()},montre:{marque:montre.marque.trim(),modele:montre.modele.trim(),reference:montre.reference.trim(),description:montre.description.trim()},devis:montre.devis,acompte:montre.acompte,notes:montre.notes.trim()}); navigate("ficheDepot",{depotId:id}); };
  const retour = () => { if(step===2&&mode==="existant"){setMode(null);setClient(C0);setStep(1);}else if(step>1)setStep(s=>s-1);else{setMode(null);setClient(C0);} };
  return <div>
    <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"16px 20px", position:"sticky", top:0, zIndex:50 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}><h1 style={{ margin:0, fontSize:20, fontWeight:700, color:T.text, fontFamily:T.font, letterSpacing:"-0.02em" }}>Nouveau dépôt</h1><span style={{ fontSize:13, color:T.textSub, fontFamily:T.font, fontWeight:500 }}>{step}/{STEPS.length}</span></div>
      <div style={{ display:"flex", gap:5 }}>{STEPS.map((s,i)=><div key={s} style={{ flex:1 }}><div style={{ height:3, borderRadius:2, background:i<step-1?"#25863A":i===step-1?T.accent:T.border, transition:"background 0.3s" }} /><div style={{ fontSize:10, fontWeight:500, marginTop:4, textAlign:"center", fontFamily:T.font, textTransform:"uppercase", letterSpacing:"0.05em", color:i===step-1?T.accent:i<step-1?"#25863A":T.textMuted }}>{s}</div></div>)}</div>
    </div>
    <div style={{ padding:"20px 20px 130px" }}>
      {step===1 && <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        {!mode && <>{<div style={{ fontSize:14, fontWeight:500, color:T.textSub, fontFamily:T.font }}>Quel type de client ?</div>}
          {[{id:"existant",icon:"👤",t:"Client existant",s:"Rechercher dans la base clients"},{id:"nouveau",icon:"➕",t:"Nouveau client",s:"Saisir les coordonnées manuellement"}].map(o=><button key={o.id} onClick={()=>setMode(o.id)} style={{ display:"flex", alignItems:"center", gap:16, padding:"16px 18px", background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.radiusLg, cursor:"pointer", textAlign:"left", fontFamily:T.font, transition:"all 0.12s", minHeight:68 }} onMouseEnter={e=>e.currentTarget.style.borderColor=T.borderFocus} onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}><span style={{ fontSize:26, flexShrink:0 }}>{o.icon}</span><div><div style={{ fontSize:15, fontWeight:600, color:T.text }}>{o.t}</div><div style={{ fontSize:13, color:T.textSub, marginTop:2 }}>{o.s}</div></div></button>)}
        </>}
        {mode==="existant" && <Card><div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}><button onClick={()=>{setMode(null);setClient(C0);}} style={{ background:T.surfaceAlt, border:`1px solid ${T.border}`, borderRadius:T.radius, padding:"5px 10px", cursor:"pointer", fontSize:13, fontFamily:T.font, color:T.text }}>← Retour</button><SectionTitle icon="👤">Client existant</SectionTitle></div><SelectClients depots={depots} onSelect={c=>{setClient(c);setStep(2);}} /></Card>}
        {mode==="nouveau" && <Card><div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}><button onClick={()=>{setMode(null);setClient(C0);}} style={{ background:T.surfaceAlt, border:`1px solid ${T.border}`, borderRadius:T.radius, padding:"5px 10px", cursor:"pointer", fontSize:13, fontFamily:T.font, color:T.text }}>← Retour</button><SectionTitle icon="➕">Nouveau client</SectionTitle></div><div style={{ display:"flex", flexDirection:"column", gap:14 }}><Grid2><Input label="Prénom *" value={client.prenom} onChange={setC("prenom")} placeholder="Jean" /><Input label="Nom *" value={client.nom} onChange={setC("nom")} placeholder="Dupont" /></Grid2><Input label="Téléphone *" value={client.tel} onChange={setC("tel")} placeholder="06 12 34 56 78" type="tel" /><Input label="Email" value={client.email} onChange={setC("email")} placeholder="jean@mail.com" type="email" /><Input label="Adresse" value={client.adresse} onChange={setC("adresse")} placeholder="12 rue des Lilas..." /></div><div style={{ marginTop:10, fontSize:12, color:T.textMuted, fontFamily:T.font }}>* Champs obligatoires</div></Card>}
      </div>}
      {step===2 && <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <div style={{ padding:"10px 14px", background:T.surfaceAlt, borderRadius:T.radius, border:`1px solid ${T.border}`, fontFamily:T.font }}><div style={{ fontSize:11, fontWeight:500, color:T.textMuted, textTransform:"uppercase", marginBottom:2 }}>Client</div><div style={{ fontSize:15, fontWeight:600, color:T.text }}>{client.prenom} {client.nom}</div><div style={{ fontSize:13, color:T.textSub }}>{client.tel}</div></div>
        <Card><SectionTitle icon="⌚">La montre</SectionTitle><div style={{ display:"flex", flexDirection:"column", gap:14 }}><Grid2><Input label="Marque *" value={montre.marque} onChange={setM("marque")} placeholder="Omega" /><Input label="Modèle *" value={montre.modele} onChange={setM("modele")} placeholder="Seamaster" /></Grid2><Input label="Référence" value={montre.reference} onChange={setM("reference")} placeholder="210.30.42..." /><Textarea label="Intervention demandée *" value={montre.description} onChange={setM("description")} placeholder="Décrivez le problème ou la révision..." rows={4} /></div></Card>
        <Card><SectionTitle icon="📷">Photos (max 3)</SectionTitle><div style={{ display:"flex", gap:12 }}>{[1,2,3].map(n=><div key={n} style={{ flex:1, aspectRatio:"1", border:`1.5px dashed ${T.border}`, borderRadius:T.radius, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:5, cursor:"pointer", background:T.surfaceAlt, color:T.textMuted, fontFamily:T.font, minHeight:72 }}><span style={{ fontSize:20 }}>+</span><span style={{ fontSize:11 }}>Photo {n}</span></div>)}</div></Card>
      </div>}
      {step===3 && <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Card style={{ background:"#F0F7FF", border:`1px solid ${T.borderFocus}30` }}><SectionTitle icon="📋">Récapitulatif</SectionTitle><div style={{ display:"flex", flexDirection:"column", gap:12 }}><InfoRow label="Client" value={`${client.prenom} ${client.nom} — ${client.tel}`} highlight /><InfoRow label="Montre" value={`${montre.marque} ${montre.modele}`} highlight /><InfoRow label="Intervention" value={montre.description} /></div></Card>
        <Card><SectionTitle icon="💶">Devis</SectionTitle><Grid2><Input label="Devis estimé (€)" value={montre.devis} onChange={setM("devis")} placeholder="0" type="number" /><Input label="Acompte (€)" value={montre.acompte} onChange={setM("acompte")} placeholder="0" type="number" /></Grid2></Card>
        <Card><SectionTitle icon="📝">Notes internes</SectionTitle><Textarea value={montre.notes} onChange={setM("notes")} placeholder="Remarques internes..." rows={3} /></Card>
      </div>}
    </div>
    {!(step===1&&mode==="existant") && <div style={{ position:"fixed", bottom:60, left:0, right:0, background:T.surface, borderTop:`1px solid ${T.border}`, padding:"12px 20px", display:"flex", gap:10, maxWidth:680, margin:"0 auto" }}>
      {(step>1||mode) && <Btn variant="ghost" size="lg" onClick={retour} style={{ flex:1 }}>← Retour</Btn>}
      {step<STEPS.length ? <Btn variant="primary" size="lg" disabled={!ok()} onClick={()=>setStep(s=>s+1)} style={{ flex:2 }}>Suivant →</Btn> : <Btn variant="primary" size="lg" onClick={handleCreer} style={{ flex:2 }}>✓ Créer le dépôt</Btn>}
    </div>}
  </div>;
};

// ── APP ───────────────────────────────────────────────────────
export default function App() {
  const { depots, creer, modifier, modClient, suppr } = useDepots();
  const [nav, setNav] = useState({ page:"dashboard", depotId:null });
  const navigate = (page, params={}) => { setNav({ page, depotId:params.depotId??null }); setTimeout(()=>window.scrollTo(0,0),0); };
  const depot = depots.find(d=>d.id===nav.depotId)??null;
  const showNav = ["dashboard","nouveau","recherche"].includes(nav.page);
  const nbPrets = depots.filter(d=>d.statut==="pret").length;

  return <>
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'); *{box-sizing:border-box;-webkit-font-smoothing:antialiased;margin:0;padding:0;} body{background:${T.bg};font-family:${T.font};} button{outline:none;-webkit-tap-highlight-color:transparent;} input::placeholder,textarea::placeholder{color:${T.textMuted};} ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-thumb{background:${T.border};border-radius:4px;}`}</style>
    <div style={{ maxWidth:680, margin:"0 auto", minHeight:"100vh", background:T.bg, position:"relative" }}>
      {nav.page==="dashboard"   && <Dashboard    depots={depots} navigate={navigate} />}
      {nav.page==="nouveau"     && <NouveauDepot depots={depots} navigate={navigate} creer={creer} />}
      {nav.page==="recherche"   && <Recherche    depots={depots} navigate={navigate} />}
      {nav.page==="ficheDepot"  && depot && <FicheDepot  depot={depot} navigate={navigate} modifier={modifier} suppr={suppr} />}
      {nav.page==="ficheClient" && depot && <FicheClient depot={depot} depots={depots} navigate={navigate} modClient={modClient} />}
      {nav.page==="impression"  && depot && <Impression  depot={depot} navigate={navigate} />}
      {showNav && <BottomNav page={nav.page} navigate={navigate} nbPrets={nbPrets} />}
    </div>
  </>;
}
