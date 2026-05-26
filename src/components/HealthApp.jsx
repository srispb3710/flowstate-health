import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import * as D from '../data';
import { estimateMeal, actCalories, ACT_DATA, MOODS } from '../intel';
import Onboarding from './Onboarding';

const T = {
  bg: "#f6f5f1", card: "#ffffff", border: "rgba(0,0,0,0.06)", shadow: "0 2px 8px rgba(0,0,0,0.04)",
  text: "#1a1a1a", textMd: "#4a4a4a", textLt: "#8a8a8a", textXlt: "#b5b5b5",
  accent: "#16a34a", accentBg: "#f0fdf4", accentBorder: "#bbf7d0", inputBg: "#f0efeb",
  warn: "#f59e0b", warnBg: "#fefce8",
};
const WATER_GOAL = 8;
const MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"];
const DAYS_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function HealthApp() {
  const { user, logout } = useAuth();
  const acc = user.uid; // family account = the logged-in Google account

  const [meta, setMeta] = useState(undefined); // undefined=loading, null=none
  const [profiles, setProfiles] = useState([]);
  const [todayLogs, setTodayLogs] = useState({}); // {profileId: log}
  const [allLogs, setAllLogs] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [view, setView] = useState("today");
  const [forceSetup, setForceSetup] = useState(false);

  // Inputs
  const [mealInput, setMealInput] = useState("");
  const [activeMealSlot, setActiveMealSlot] = useState(null);
  const [actForm, setActForm] = useState({ type: "walk", value: "" });
  const [showActForm, setShowActForm] = useState(false);
  const [metricInput, setMetricInput] = useState({ id: "", value: "" });

  const date = todayStr();

  // Subscriptions
  useEffect(() => {
    const unsubs = [
      D.subscribeMeta(acc, setMeta),
      D.subscribeProfiles(acc, (ps) => {
        setProfiles(ps);
        if (ps.length > 0 && !activeProfile) setActiveProfile(ps[0].id);
      }),
      D.subscribeDayLogs(acc, date, setTodayLogs),
      D.subscribeAllLogs(acc, setAllLogs),
    ];
    return () => unsubs.forEach(u => u && u());
    // eslint-disable-next-line
  }, [acc]);

  const profile = profiles.find(p => p.id === activeProfile);
  const log = todayLogs[activeProfile] || { meals: [[], [], [], []], water: 0, activities: [], mood: null, metricValues: {} };

  // Save helper (debounce-free, Firestore handles it)
  const save = (patch) => {
    D.saveDayLog(acc, activeProfile, date, { ...log, ...patch });
  };

  // ── Loading / Setup gates ──
  if (meta === undefined) {
    return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: T.bg, fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ textAlign: "center" }}><div style={{ fontSize: 40, marginBottom: 12 }}>🌿</div><div style={{ color: T.textLt }}>Loading...</div></div>
    </div>;
  }

  if (forceSetup || profiles.length === 0 || !meta?.setupComplete) {
    return <Onboarding
      existingProfiles={profiles}
      onAddProfile={(p) => D.addProfile(acc, p)}
      onComplete={() => { D.updateMeta(acc, { setupComplete: true }); setForceSetup(false); }}
    />;
  }

  // ── Meal logging ──
  const logMeal = (slotIdx, desc) => {
    const text = (desc ?? mealInput).trim();
    if (!text) return;
    const est = estimateMeal(text);
    const meals = log.meals.map(s => [...s]);
    meals[slotIdx].push({ desc: text, cal: est.cal, protein: est.protein, carbs: est.carbs, fats: est.fats, fuzzy: !!est.fuzzy });
    save({ meals });
    setMealInput("");
    setActiveMealSlot(null);
  };
  const removeMeal = (slotIdx, entryIdx) => {
    const meals = log.meals.map(s => [...s]);
    meals[slotIdx].splice(entryIdx, 1);
    save({ meals });
  };

  // ── Totals ──
  const flat = log.meals.flat();
  const totalCal = flat.reduce((s, m) => s + (m.cal || 0), 0);
  const totalP = flat.reduce((s, m) => s + (m.protein || 0), 0);
  const totalC = flat.reduce((s, m) => s + (m.carbs || 0), 0);
  const totalF = flat.reduce((s, m) => s + (m.fats || 0), 0);
  const burned = (log.activities || []).reduce((s, a) => s + actCalories(a.type, a.value), 0);
  const netCal = totalCal - burned;
  const calTarget = profile?.calorieTarget || 1600;
  const remaining = calTarget - netCal;

  const addActivity = () => {
    if (!actForm.value) return;
    save({ activities: [...(log.activities || []), { type: actForm.type, value: parseInt(actForm.value) || 0 }] });
    setActForm({ type: "walk", value: "" });
    setShowActForm(false);
  };

  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  // ═══ CAL RING ═══
  const CalRing = () => {
    const pct = Math.min((netCal / calTarget) * 100, 100);
    const r = 50, circ = 2 * Math.PI * r;
    const over = netCal > calTarget;
    const color = over ? "#ef4444" : netCal > calTarget * 0.85 ? T.warn : T.accent;
    return (
      <div style={{ position: "relative", width: 130, height: 130, flexShrink: 0 }}>
        <svg width="130" height="130" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="65" cy="65" r={r} fill="none" stroke={T.inputBg} strokeWidth="8" />
          <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={circ} strokeDashoffset={circ - (pct / 100) * circ} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s" }} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontSize: 22, fontWeight: 800, color }}>{netCal}</div>
          <div style={{ fontSize: 9, color: T.textLt }}>of {calTarget}</div>
        </div>
      </div>
    );
  };

  // ═══ TODAY ═══
  const TodayView = () => (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Newsreader', Georgia, serif" }}>{profile.emoji} {profile.name}'s Day</h2>
        <div style={{ fontSize: 12, color: T.textLt }}>{todayLabel}</div>
      </div>

      {/* Calorie dashboard */}
      <div style={{ padding: "18px 20px", borderRadius: 18, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14, display: "flex", alignItems: "center", gap: 18 }}>
        <CalRing />
        <div style={{ flex: 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
            <div><div style={{ fontSize: 10, color: T.textLt }}>Eaten</div><div style={{ fontSize: 18, fontWeight: 800 }}>{totalCal}</div></div>
            <div><div style={{ fontSize: 10, color: T.textLt }}>Burned</div><div style={{ fontSize: 18, fontWeight: 800, color: T.warn }}>-{burned}</div></div>
          </div>
          <div style={{ padding: "8px 12px", borderRadius: 8, background: remaining > 0 ? T.accentBg : "#fef2f2", border: `1px solid ${remaining > 0 ? T.accentBorder : "#fecaca"}` }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: remaining > 0 ? T.accent : "#ef4444" }}>{remaining > 0 ? `${remaining} cal left` : `${Math.abs(remaining)} over`}</div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            {[["P", totalP, "#3b82f6"], ["C", totalC, "#f59e0b"], ["F", totalF, "#ef4444"]].map(([l, v, c]) => (
              <div key={l} style={{ flex: 1, textAlign: "center" }}><div style={{ fontSize: 14, fontWeight: 800, color: c }}>{v}g</div><div style={{ fontSize: 9, color: T.textLt }}>{l}</div></div>
            ))}
          </div>
        </div>
      </div>

      {/* Meals */}
      <div style={{ padding: "16px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>🍽️ Meals</div>
        {MEAL_SLOTS.map((slot, si) => {
          const entries = (log.meals && log.meals[si]) || [];
          const slotCal = entries.reduce((s, e) => s + (e.cal || 0), 0);
          return (
            <div key={slot} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: T.textLt, textTransform: "uppercase", letterSpacing: 1 }}>{slot}</span>
                {slotCal > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: T.accent }}>{slotCal} cal</span>}
              </div>
              {entries.map((e, ei) => (
                <div key={ei} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 8, background: T.accentBg, border: `1px solid ${T.accentBorder}`, marginBottom: 3 }}>
                  <span style={{ fontSize: 12, color: T.textMd, flex: 1 }}>✓ {e.desc}</span>
                  <span style={{ fontSize: 10, color: T.accent, fontWeight: 700 }}>{e.cal}cal</span>
                  <span style={{ fontSize: 9, color: T.textLt }}>P{e.protein} C{e.carbs} F{e.fats}</span>
                  {e.fuzzy && <span style={{ fontSize: 8, padding: "1px 4px", borderRadius: 3, background: "#fefce8", color: "#d97706" }}>~est</span>}
                  <span onClick={() => removeMeal(si, ei)} style={{ cursor: "pointer", fontSize: 12, color: T.textXlt }}>×</span>
                </div>
              ))}
              {activeMealSlot === si ? (
                <div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <input value={mealInput} onChange={e => setMealInput(e.target.value)} autoFocus
                      placeholder='Type what you ate (e.g. "dal rice")'
                      onKeyDown={e => e.key === "Enter" && logMeal(si)}
                      style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.inputBg, color: T.text, fontSize: 13, fontFamily: "'DM Sans',sans-serif", outline: "none" }} />
                    <button onClick={() => logMeal(si)} style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: T.accent, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Log</button>
                  </div>
                  {mealInput.trim() && (() => { const p = estimateMeal(mealInput); return (
                    <div style={{ padding: "6px 10px", borderRadius: 6, background: "#f0f9ff", border: "1px solid #bae6fd", marginBottom: 6, fontSize: 11, color: "#0369a1" }}>📊 ~{p.cal} cal · P{p.protein}g C{p.carbs}g F{p.fats}g {p.fuzzy && "(approx)"}</div>
                  ); })()}
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {(profile.favMeals || []).slice(0, 5).map(fm => (
                      <button key={fm} onClick={() => logMeal(si, fm)} style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.card, color: T.textMd, fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>⚡ {fm}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <button onClick={() => { setActiveMealSlot(si); setMealInput(""); }} style={{ width: "100%", padding: "8px", borderRadius: 8, border: `1.5px dashed ${T.border}`, background: "transparent", color: T.textLt, fontSize: 12, cursor: "pointer" }}>+ Log {slot.toLowerCase()}</button>
              )}
            </div>
          );
        })}
      </div>

      {/* Water */}
      <div style={{ padding: "14px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>💧 Water</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: log.water >= WATER_GOAL ? T.accent : T.textLt }}>{log.water}/{WATER_GOAL}</span>
        </div>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          {Array.from({ length: WATER_GOAL }).map((_, i) => (
            <div key={i} onClick={() => save({ water: i < log.water ? log.water - 1 : log.water + 1 })} style={{ width: 34, height: 40, borderRadius: 7, cursor: "pointer", background: i < log.water ? "linear-gradient(180deg,#3b82f6,#60a5fa)" : T.inputBg, border: i < log.water ? "none" : `1.5px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{i < log.water ? "💧" : ""}</div>
          ))}
          <div onClick={() => save({ water: (log.water || 0) + 1 })} style={{ width: 40, height: 40, borderRadius: 7, border: `2px dashed ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, cursor: "pointer", color: T.textLt }}>+</div>
        </div>
      </div>

      {/* Activity */}
      <div style={{ padding: "14px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>🏃 Activity</span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {burned > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: T.warn }}>🔥 {burned} cal</span>}
            <button onClick={() => setShowActForm(!showActForm)} style={{ padding: "5px 12px", borderRadius: 7, border: `1px solid ${T.border}`, background: T.inputBg, color: T.textMd, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>+ Add</button>
          </div>
        </div>
        {(log.activities || []).length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: showActForm ? 10 : 0 }}>
            {log.activities.map((a, i) => { const act = ACT_DATA.find(x => x.id === a.type); return (
              <div key={i} style={{ padding: "8px 12px", borderRadius: 9, background: T.accentBg, border: `1px solid ${T.accentBorder}`, display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 16 }}>{act?.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: T.textMd }}>{a.value} {act?.unit}</span>
                <span style={{ fontSize: 10, color: T.accent, fontWeight: 700 }}>🔥{actCalories(a.type, a.value)}</span>
              </div>
            ); })}
          </div>
        )}
        {showActForm && (
          <div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
              {ACT_DATA.map(a => (
                <button key={a.id} onClick={() => setActForm(p => ({ ...p, type: a.id }))} style={{ padding: "7px 12px", borderRadius: 8, border: actForm.type === a.id ? `2px solid ${T.accent}` : `1px solid ${T.border}`, background: actForm.type === a.id ? T.accentBg : T.card, color: actForm.type === a.id ? T.accent : T.textMd, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{a.icon} {a.name}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <input type="number" value={actForm.value} onChange={e => setActForm(p => ({ ...p, value: e.target.value }))} placeholder={ACT_DATA.find(a => a.id === actForm.type)?.unit} style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.inputBg, color: T.text, fontSize: 14, fontFamily: "'DM Sans',sans-serif", outline: "none" }} />
              <button onClick={addActivity} style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: T.accent, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Add</button>
            </div>
            {actForm.value && <div style={{ marginTop: 6, fontSize: 11, color: T.warn, fontWeight: 600 }}>🔥 ~{actCalories(actForm.type, parseInt(actForm.value) || 0)} cal burn</div>}
          </div>
        )}
      </div>

      {/* Mood */}
      <div style={{ padding: "14px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>How are you feeling?</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {MOODS.map(m => (
            <div key={m.emoji} onClick={() => save({ mood: m.emoji })} style={{ width: 54, height: 64, borderRadius: 12, cursor: "pointer", background: log.mood === m.emoji ? T.accentBg : T.inputBg, border: log.mood === m.emoji ? `2px solid ${T.accent}` : `1.5px solid ${T.border}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
              <span style={{ fontSize: 22 }}>{m.emoji}</span>
              <span style={{ fontSize: 8, fontWeight: 600, color: log.mood === m.emoji ? T.accent : T.textLt }}>{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics */}
      {(profile.metrics || []).length > 0 && (
        <div style={{ padding: "14px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 14 }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>📊 Health Check-in</div>
          {profile.metrics.map(m => {
            const mid = m.id || m.name;
            const val = (log.metricValues || {})[mid];
            return (
              <div key={mid} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 16 }}>{m.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: T.textMd, minWidth: 100 }}>{m.name}</span>
                {val !== undefined ? (
                  <span style={{ padding: "5px 10px", borderRadius: 7, background: T.accentBg, border: `1px solid ${T.accentBorder}`, fontSize: 13, fontWeight: 700, color: T.accent }}>{val} {m.unit}
                    <span onClick={() => { const mv = { ...(log.metricValues || {}) }; delete mv[mid]; save({ metricValues: mv }); }} style={{ marginLeft: 6, cursor: "pointer", color: T.textXlt }}>×</span>
                  </span>
                ) : (
                  <div style={{ display: "flex", gap: 4, flex: 1 }}>
                    <input type="number" value={metricInput.id === mid ? metricInput.value : ""} onChange={e => setMetricInput({ id: mid, value: e.target.value })} placeholder={m.unit}
                      onKeyDown={e => { if (e.key === "Enter" && metricInput.value) { save({ metricValues: { ...(log.metricValues || {}), [mid]: parseFloat(metricInput.value) } }); setMetricInput({ id: "", value: "" }); } }}
                      style={{ width: 70, padding: "6px 8px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.inputBg, color: T.text, fontSize: 12, fontFamily: "'DM Sans',sans-serif", outline: "none" }} />
                    <button onClick={() => { if (metricInput.id === mid && metricInput.value) { save({ metricValues: { ...(log.metricValues || {}), [mid]: parseFloat(metricInput.value) } }); setMetricInput({ id: "", value: "" }); } }} style={{ padding: "6px 10px", borderRadius: 6, border: "none", background: T.accent, color: "#fff", fontSize: 10, fontWeight: 700, cursor: "pointer" }}>Log</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Goals */}
      {(profile.goals || []).length > 0 && (
        <div style={{ padding: "14px 18px", borderRadius: 14, background: T.accentBg, border: `1px solid ${T.accentBorder}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.textLt, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{profile.name}'s Goals</div>
          {profile.goals.map(g => <div key={g} style={{ fontSize: 13, color: T.textMd, padding: "2px 0" }}>✦ {g}</div>)}
        </div>
      )}
    </div>
  );

  // ═══ FAMILY ═══
  const FamilyView = () => (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16, fontFamily: "'Newsreader', Georgia, serif" }}>👨‍👩‍👧‍👦 Family Today</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {profiles.map(p => {
          const l = todayLogs[p.id] || { meals: [[], [], [], []], water: 0, activities: [], mood: null };
          const pCal = (l.meals || []).flat().reduce((s, m) => s + (m.cal || 0), 0);
          const pBurn = (l.activities || []).reduce((s, a) => s + actCalories(a.type, a.value), 0);
          const pNet = pCal - pBurn;
          const mealsN = (l.meals || []).filter(s => s.length > 0).length;
          const totalAct = (l.activities || []).reduce((s, a) => { const x = ACT_DATA.find(z => z.id === a.type); return s + (x?.unit === "min" ? a.value : 0); }, 0);
          return (
            <div key={p.id} onClick={() => { setActiveProfile(p.id); setView("today"); }} style={{ padding: "16px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, cursor: "pointer" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 24 }}>{p.emoji}</span>
                <div><div style={{ fontSize: 16, fontWeight: 800 }}>{p.name}</div><div style={{ fontSize: 11, color: T.textLt }}>{l.mood || "—"} · {pNet}/{p.calorieTarget} cal</div></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
                {[["💧", `${l.water}/${WATER_GOAL}`, l.water >= 6], ["🍽️", `${mealsN}/4`, mealsN >= 3], ["🏃", totalAct > 0 ? totalAct + "m" : "—", totalAct >= 20], ["🔥", pBurn || "—", pBurn >= 100]].map(([icon, val, good], i) => (
                  <div key={i} style={{ textAlign: "center", padding: "6px 0", borderRadius: 6, background: good ? T.accentBg : T.inputBg, border: `1px solid ${good ? T.accentBorder : T.border}` }}>
                    <div style={{ fontSize: 12 }}>{icon}</div><div style={{ fontSize: 12, fontWeight: 700, color: T.textMd }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ═══ TRENDS ═══
  const TrendsView = () => {
    // Build real trend from allLogs for this profile
    const profileLogs = allLogs.filter(l => l.profileId === activeProfile).sort((a, b) => a.date.localeCompare(b.date));
    return (
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16, fontFamily: "'Newsreader', Georgia, serif" }}>{profile.emoji} {profile.name}'s Trends</h2>
        {(profile.metrics || []).map(m => {
          const mid = m.id || m.name;
          const points = profileLogs.map(l => (l.metricValues || {})[mid]).filter(v => v !== undefined);
          const cur = points[points.length - 1];
          const improving = points.length >= 2 ? (m.target === "down" ? cur < points[0] : cur > points[0]) : null;
          return (
            <div key={mid} style={{ padding: "16px 18px", borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{m.icon} {m.name}</span>
                {cur !== undefined ? <div><span style={{ fontSize: 20, fontWeight: 800, color: improving === null ? T.text : improving ? T.accent : T.warn }}>{cur}</span><span style={{ fontSize: 11, color: T.textLt }}> {m.unit}</span></div> : <span style={{ fontSize: 12, color: T.textXlt }}>No data yet</span>}
              </div>
              {points.length >= 2 ? (
                <div style={{ display: "flex", gap: 2, alignItems: "flex-end", height: 36 }}>
                  {points.map((v, i) => { const mn = Math.min(...points), mx = Math.max(...points), rng = mx - mn || 1; return <div key={i} style={{ flex: 1, height: 6 + ((v - mn) / rng) * 30, borderRadius: 2, background: i === points.length - 1 ? T.accent : `${T.accent}40` }} />; })}
                </div>
              ) : (
                <div style={{ fontSize: 11, color: T.textXlt }}>Log this metric for 2+ days to see your trend.</div>
              )}
            </div>
          );
        })}
        {(profile.metrics || []).length === 0 && <div style={{ textAlign: "center", padding: 40, color: T.textLt }}>No metrics set up. Add some in Setup.</div>}
      </div>
    );
  };

  const VIEWS = [{ key: "today", icon: "📋", label: "Today" }, { key: "family", icon: "👨‍👩‍👧‍👦", label: "Family" }, { key: "trends", icon: "📊", label: "Trends" }];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'DM Sans', sans-serif", color: T.text }}>
      <div style={{ padding: "12px 16px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "rgba(246,245,241,0.94)", backdropFilter: "blur(12px)", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 20 }}>🌿</span><span style={{ fontSize: 17, fontWeight: 800 }}>FlowState Health</span></div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => setForceSetup(true)} style={{ background: "none", border: `1px solid ${T.border}`, borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 11, color: T.textLt }}>⚙️ Setup</button>
          <button onClick={logout} style={{ background: "none", border: `1px solid ${T.border}`, borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 11, color: T.textLt }}>Sign out</button>
        </div>
      </div>

      {/* Profile tabs */}
      <div style={{ display: "flex", gap: 5, padding: "8px 12px", borderBottom: `1px solid ${T.border}`, background: "rgba(246,245,241,0.9)", position: "sticky", top: 49, zIndex: 10, overflowX: "auto" }}>
        {profiles.map(p => (
          <button key={p.id} onClick={() => { setActiveProfile(p.id); if (view !== "family") setView("today"); }} style={{ padding: "7px 14px", borderRadius: 20, border: "none", cursor: "pointer", background: activeProfile === p.id ? (p.color || T.accent) : T.card, color: activeProfile === p.id ? "#fff" : T.textMd, fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 5, boxShadow: activeProfile === p.id ? `0 2px 8px ${(p.color || T.accent)}30` : T.shadow, whiteSpace: "nowrap", flexShrink: 0 }}><span>{p.emoji}</span>{p.name}</button>
        ))}
      </div>

      {/* View tabs */}
      <div style={{ display: "flex", gap: 2, padding: "0 12px", borderBottom: `1px solid ${T.border}` }}>
        {VIEWS.map(v => (
          <button key={v.key} onClick={() => setView(v.key)} style={{ padding: "9px 12px", background: "none", border: "none", cursor: "pointer", borderBottom: view === v.key ? `2px solid ${T.accent}` : "2px solid transparent", color: view === v.key ? T.accent : T.textLt, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><span>{v.icon}</span><span>{v.label}</span></button>
        ))}
      </div>

      <div style={{ padding: "18px 14px 80px" }}>
        {view === "today" && profile && <TodayView />}
        {view === "family" && <FamilyView />}
        {view === "trends" && profile && <TrendsView />}
      </div>
    </div>
  );
}
