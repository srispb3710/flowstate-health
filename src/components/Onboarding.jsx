import { useState } from 'react';
import { calcTDEE, COMMON_METRICS, HEALTH_GOAL_OPTIONS, COMMON_FAV_MEALS } from '../intel';

const T = {
  bg: "#f6f5f1", card: "#ffffff", border: "rgba(0,0,0,0.06)", shadow: "0 2px 8px rgba(0,0,0,0.04)",
  text: "#1a1a1a", textMd: "#4a4a4a", textLt: "#8a8a8a", textXlt: "#b5b5b5",
  accent: "#16a34a", accentBg: "#f0fdf4", accentBorder: "#bbf7d0", inputBg: "#f0efeb",
};
const EMOJIS = ["💜","💚","💙","🧡","❤️","💛","🩵","🤍","🌸","⭐","🌿","🔥","☀️","🌙"];
const COLORS = ["#8b5cf6","#16a34a","#2563eb","#f59e0b","#ef4444","#ec4899","#06b6d4","#84cc16"];
const ACTIVITY_MULTS = [
  { label: "Sedentary", mult: 1.2 }, { label: "Light", mult: 1.375 },
  { label: "Moderate", mult: 1.55 }, { label: "Very Active", mult: 1.725 },
];

function Pill({ label, active, onClick }) {
  return <button onClick={onClick} style={{
    padding: "6px 12px", borderRadius: 18, fontSize: 12, fontWeight: 600, cursor: "pointer",
    border: active ? `2px solid ${T.accent}` : `2px solid ${T.border}`,
    background: active ? T.accentBg : T.card, color: active ? T.accent : T.textLt,
    fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s",
  }}>{label}</button>;
}

function Input({ value, onChange, placeholder, type = "text", style: s = {} }) {
  return <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
    style={{ padding: "10px 12px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.inputBg,
      color: T.text, fontSize: 13, fontFamily: "'DM Sans', sans-serif", outline: "none", width: "100%", ...s }} />;
}

export default function Onboarding({ onAddProfile, onComplete, existingProfiles }) {
  const [building, setBuilding] = useState(existingProfiles.length === 0);
  const [p, setP] = useState({
    name: "", emoji: "💜", color: COLORS[0],
    weight: "", height: "", age: "", sex: "female", activityMult: 1.375,
    calorieTarget: 1600, goals: [], metrics: [], favMeals: [],
  });
  const [useCalc, setUseCalc] = useState(true);

  const suggestedCal = (p.weight && p.height && p.age)
    ? Math.round(calcTDEE({ weight: +p.weight, height: +p.height, age: +p.age, sex: p.sex, activityMult: p.activityMult }) * 0.85)
    : null;

  const toggleArr = (field, val) => setP(prev => ({
    ...prev, [field]: prev[field].includes(val) ? prev[field].filter(x => x !== val) : [...prev[field], val]
  }));

  const toggleMetric = (m) => setP(prev => {
    const exists = prev.metrics.find(x => x.name === m.name);
    return { ...prev, metrics: exists ? prev.metrics.filter(x => x.name !== m.name) : [...prev.metrics, m] };
  });

  const save = () => {
    if (!p.name.trim()) return;
    onAddProfile({
      name: p.name.trim(), emoji: p.emoji, color: p.color,
      calorieTarget: useCalc && suggestedCal ? suggestedCal : (+p.calorieTarget || 1600),
      goals: p.goals, metrics: p.metrics, favMeals: p.favMeals,
      order: existingProfiles.length,
    });
    setP({ name: "", emoji: EMOJIS[(existingProfiles.length + 1) % EMOJIS.length], color: COLORS[(existingProfiles.length + 1) % COLORS.length],
      weight: "", height: "", age: "", sex: "female", activityMult: 1.375, calorieTarget: 1600, goals: [], metrics: [], favMeals: [] });
    setBuilding(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'DM Sans', sans-serif", color: T.text }}>
      <div style={{ padding: "16px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 20 }}>🌿</span>
        <span style={{ fontSize: 17, fontWeight: 800 }}>FlowState Health</span>
        <span style={{ fontSize: 12, color: T.textLt }}>Setup</span>
      </div>

      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px 60px" }}>
        {!building ? (
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 800, fontFamily: "'Newsreader', Georgia, serif", marginBottom: 6 }}>Family Profiles</h2>
            <p style={{ fontSize: 13, color: T.textLt, marginBottom: 20 }}>Add everyone who's tracking their health together.</p>

            {existingProfiles.map(prof => (
              <div key={prof.id} style={{ padding: "14px 16px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, boxShadow: T.shadow, marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 24 }}>{prof.emoji}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{prof.name}</div>
                  <div style={{ fontSize: 11, color: T.textLt }}>{prof.calorieTarget} cal/day · {prof.goals.length} goals · {prof.metrics.length} metrics</div>
                </div>
              </div>
            ))}

            <button onClick={() => setBuilding(true)} style={{ width: "100%", padding: 14, borderRadius: 12, border: `2px dashed ${T.border}`, background: "transparent", color: T.textLt, fontSize: 14, fontWeight: 600, cursor: "pointer", marginTop: 8, fontFamily: "'DM Sans', sans-serif" }}>
              + Add a family member
            </button>

            {existingProfiles.length > 0 && (
              <button onClick={onComplete} style={{ width: "100%", padding: 14, borderRadius: 12, border: "none", background: T.accent, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 16, boxShadow: `0 4px 16px ${T.accent}30`, fontFamily: "'DM Sans', sans-serif" }}>
                Start Tracking →
              </button>
            )}
          </div>
        ) : (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Newsreader', Georgia, serif", marginBottom: 16 }}>New Profile</h2>

            {/* Name + emoji */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Name</div>
              <Input value={p.name} onChange={v => setP(prev => ({ ...prev, name: v }))} placeholder="e.g. Mom, Dad, your name" />
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Pick an emoji</div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {EMOJIS.map(e => (
                  <div key={e} onClick={() => setP(prev => ({ ...prev, emoji: e }))} style={{
                    width: 40, height: 40, borderRadius: 10, cursor: "pointer", fontSize: 20,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    background: p.emoji === e ? T.accentBg : T.card, border: p.emoji === e ? `2px solid ${T.accent}` : `1px solid ${T.border}`,
                  }}>{e}</div>
                ))}
              </div>
            </div>

            {/* Calorie target — calculator or manual */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Calorie Target</div>
              <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                <Pill label="Calculate for me" active={useCalc} onClick={() => setUseCalc(true)} />
                <Pill label="I'll set it" active={!useCalc} onClick={() => setUseCalc(false)} />
              </div>
              {useCalc ? (
                <div style={{ padding: 14, borderRadius: 12, background: T.card, border: `1px solid ${T.border}` }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                    <div style={{ flex: 1 }}><div style={{ fontSize: 10, color: T.textLt, marginBottom: 2 }}>Weight (lb)</div><Input type="number" value={p.weight} onChange={v => setP(prev => ({ ...prev, weight: v }))} placeholder="150" /></div>
                    <div style={{ flex: 1 }}><div style={{ fontSize: 10, color: T.textLt, marginBottom: 2 }}>Height (in)</div><Input type="number" value={p.height} onChange={v => setP(prev => ({ ...prev, height: v }))} placeholder="64" /></div>
                    <div style={{ flex: 1 }}><div style={{ fontSize: 10, color: T.textLt, marginBottom: 2 }}>Age</div><Input type="number" value={p.age} onChange={v => setP(prev => ({ ...prev, age: v }))} placeholder="30" /></div>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                    <Pill label="Female" active={p.sex === "female"} onClick={() => setP(prev => ({ ...prev, sex: "female" }))} />
                    <Pill label="Male" active={p.sex === "male"} onClick={() => setP(prev => ({ ...prev, sex: "male" }))} />
                  </div>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
                    {ACTIVITY_MULTS.map(a => <Pill key={a.label} label={a.label} active={p.activityMult === a.mult} onClick={() => setP(prev => ({ ...prev, activityMult: a.mult }))} />)}
                  </div>
                  {suggestedCal && (
                    <div style={{ padding: "10px 14px", borderRadius: 10, background: T.accentBg, border: `1px solid ${T.accentBorder}`, textAlign: "center" }}>
                      <div style={{ fontSize: 11, color: T.accent, fontWeight: 600 }}>Suggested target (15% deficit)</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: T.accent }}>{suggestedCal} cal/day</div>
                    </div>
                  )}
                </div>
              ) : (
                <Input type="number" value={p.calorieTarget} onChange={v => setP(prev => ({ ...prev, calorieTarget: v }))} placeholder="1600" />
              )}
            </div>

            {/* Goals */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Health Goals</div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {HEALTH_GOAL_OPTIONS.map(g => <Pill key={g} label={g} active={p.goals.includes(g)} onClick={() => toggleArr("goals", g)} />)}
              </div>
            </div>

            {/* Metrics */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Metrics to Track</div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {COMMON_METRICS.map(m => <Pill key={m.name} label={`${m.icon} ${m.name}`} active={!!p.metrics.find(x => x.name === m.name)} onClick={() => toggleMetric(m)} />)}
              </div>
            </div>

            {/* Fav meals */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.textMd, marginBottom: 6 }}>Favorite Meals <span style={{ fontWeight: 400, color: T.textXlt }}>(for quick logging)</span></div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {COMMON_FAV_MEALS.map(m => <Pill key={m} label={m} active={p.favMeals.includes(m)} onClick={() => toggleArr("favMeals", m)} />)}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              {existingProfiles.length > 0 && <button onClick={() => setBuilding(false)} style={{ padding: "12px 20px", borderRadius: 10, border: `1px solid ${T.border}`, background: T.card, color: T.textLt, fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Cancel</button>}
              <button onClick={save} disabled={!p.name.trim()} style={{ flex: 1, padding: "12px 0", borderRadius: 10, border: "none", background: p.name.trim() ? T.accent : T.inputBg, color: p.name.trim() ? "#fff" : T.textXlt, fontSize: 14, fontWeight: 700, cursor: p.name.trim() ? "pointer" : "default", fontFamily: "'DM Sans', sans-serif" }}>
                Save Profile
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
