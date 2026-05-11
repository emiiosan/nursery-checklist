"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Garden, CHECKLIST_CATEGORIES, SCORE_CATEGORIES,
  TOTAL_CHECKLIST, MAX_SCORE, calcTotal, newGarden,
} from "@/lib/data";

// ─── Small UI helpers ─────────────────────────────────────────────

function ScoreBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, background: "#f0f0f0", borderRadius: 99, height: 8, overflow: "hidden" }}>
        <div style={{ height: 8, borderRadius: 99, background: color, width: `${pct}%`, transition: "width 0.4s" }} />
      </div>
      <span style={{ fontSize: 12, color: "#888", minWidth: 36, textAlign: "right" }}>{value}/{max}</span>
    </div>
  );
}

function ScoreRing({ score, max, size = 80, color = "#e91e8c" }: {
  score: number; max: number; size?: number; color?: string;
}) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? score / max : 0;
  const grade = pct >= 0.85 ? "S" : pct >= 0.7 ? "A" : pct >= 0.55 ? "B" : pct >= 0.4 ? "C" : "D";
  const gradeColor = pct >= 0.85 ? "#f9a825" : pct >= 0.7 ? "#43a047" : pct >= 0.55 ? "#1e88e5" : pct >= 0.4 ? "#8e24aa" : "#ccc";
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f0f0f0" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.6s" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: size * 0.22, fontWeight: 800, color: "#222", lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: size * 0.13, color: "#999" }}>/{max}</span>
        <span style={{ fontSize: size * 0.18, fontWeight: 700, color: gradeColor, marginTop: 1 }}>{grade}</span>
      </div>
    </div>
  );
}

// ─── PIN Screen ───────────────────────────────────────────────────

function PinScreen({ onEnter }: { onEnter: (pin: string) => void }) {
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");

  const submit = () => {
    const trimmed = val.trim();
    if (trimmed.length < 3) { setErr("3文字以上で入力してください"); return; }
    onEnter(trimmed);
  };

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg,#ff8a65,#e91e8c)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{
        background: "white", borderRadius: 24, padding: 36, maxWidth: 380, width: "100%",
        boxShadow: "0 20px 60px rgba(0,0,0,0.2)", textAlign: "center",
      }}>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🌸</div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: "#222", marginBottom: 6 }}>
          保育園見学チェックリスト
        </h1>
        <p style={{ fontSize: 13, color: "#888", marginBottom: 28, lineHeight: 1.6 }}>
          家族で決めた合言葉・PINを入力すると<br />同じデータを共有できます
        </p>

        <input
          type="text"
          placeholder="合言葉を入力（例: sakura2025）"
          value={val}
          onChange={e => { setVal(e.target.value); setErr(""); }}
          onKeyDown={e => e.key === "Enter" && submit()}
          style={{
            width: "100%", padding: "14px 16px", borderRadius: 12, fontSize: 16,
            border: err ? "2px solid #e91e8c" : "2px solid #eee",
            outline: "none", textAlign: "center", color: "#222",
            marginBottom: 8,
          }}
          autoFocus
        />
        {err && <p style={{ fontSize: 12, color: "#e91e8c", marginBottom: 8 }}>{err}</p>}

        <button onClick={submit} style={{
          width: "100%", padding: "14px", borderRadius: 12, border: "none",
          background: "linear-gradient(135deg,#ff8a65,#e91e8c)",
          color: "white", fontSize: 16, fontWeight: 700, marginTop: 8,
          boxShadow: "0 4px 16px rgba(233,30,140,0.35)",
        }}>
          はじめる →
        </button>

        <p style={{ fontSize: 11, color: "#bbb", marginTop: 20, lineHeight: 1.6 }}>
          ※ 合言葉が同じなら夫婦・家族間でデータ共有できます<br />
          ※ 忘れずにメモしておいてください
        </p>
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────

export default function NurseryApp() {
  const [pin, setPin] = useState<string | null>(null);
  const [gardens, setGardens] = useState<Garden[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [view, setView] = useState<"checklist" | "score" | "memo" | "compare">("checklist");
  const [activeCheckCat, setActiveCheckCat] = useState("environment");
  const [activeScoreCat, setActiveScoreCat] = useState("sc_staff");
  const [showGardenList, setShowGardenList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [loading, setLoading] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load data from KV when PIN is entered
  const handlePin = useCallback(async (p: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gardens?pin=${encodeURIComponent(p)}`);
      const json = await res.json();
      const loaded: Garden[] = json.gardens ?? [];
      const initial = loaded.length > 0 ? loaded : [newGarden("1園目")];
      setGardens(initial);
      setActiveId(initial[0].id);
      setPin(p);
    } catch {
      // Fallback: start fresh
      const g = newGarden("1園目");
      setGardens([g]);
      setActiveId(g.id);
      setPin(p);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-save to KV whenever gardens change (debounced 1.5s)
  useEffect(() => {
    if (!pin || gardens.length === 0) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaving(true);
    setSaveStatus("idle");
    saveTimer.current = setTimeout(async () => {
      try {
        await fetch("/api/gardens", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin, gardens }),
        });
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      } finally {
        setSaving(false);
      }
    }, 1500);
  }, [gardens, pin]);

  const garden = gardens.find(g => g.id === activeId) ?? gardens[0];

  const update = (fn: (g: Garden) => Garden) => {
    setGardens(gs => gs.map(g => g.id === garden?.id ? fn(g) : g));
  };

  const addGarden = () => {
    const g = newGarden(`${gardens.length + 1}園目`);
    setGardens(gs => [...gs, g]);
    setActiveId(g.id);
    setShowGardenList(false);
    setView("checklist");
  };

  const deleteGarden = (id: string) => {
    if (gardens.length <= 1) return;
    const next = gardens.find(g => g.id !== id)!;
    setGardens(gs => gs.filter(g => g.id !== id));
    setActiveId(next.id);
  };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#faf7f4" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🌸</div>
        <div style={{ color: "#e91e8c", fontWeight: 700 }}>読み込み中...</div>
      </div>
    </div>
  );

  if (!pin) return <PinScreen onEnter={handlePin} />;

  if (!garden) return null;

  const checkedCount = Object.values(garden.checked ?? {}).filter(Boolean).length;
  const totalScore = calcTotal(garden.scores ?? {});
  const checkPct = Math.round((checkedCount / TOTAL_CHECKLIST) * 100);
  const rankedGardens = [...gardens].sort((a, b) => calcTotal(b.scores ?? {}) - calcTotal(a.scores ?? {}));

  return (
    <div style={{ minHeight: "100vh", background: "#faf7f4", paddingBottom: 80 }}>

      {/* ── HEADER ── */}
      <div style={{
        background: "linear-gradient(135deg,#ff8a65,#e91e8c)",
        padding: "28px 20px 20px", color: "white",
        boxShadow: "0 4px 24px rgba(233,30,140,0.25)",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 11, opacity: 0.8, letterSpacing: 2, marginBottom: 4 }}>🌸 NURSERY VISIT</div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>保育園見学チェックリスト</div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {/* save indicator */}
              <span style={{ fontSize: 11, opacity: 0.8 }}>
                {saving ? "保存中…" : saveStatus === "saved" ? "✓ 保存済" : saveStatus === "error" ? "⚠ 保存失敗" : ""}
              </span>
              <button onClick={() => setShowGardenList(v => !v)} style={{
                background: "rgba(255,255,255,0.2)", border: "1.5px solid rgba(255,255,255,0.5)",
                borderRadius: 10, color: "white", padding: "6px 12px", fontSize: 12,
                cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap",
              }}>
                🏡 {gardens.length}園 ▾
              </button>
            </div>
          </div>

          {/* Garden selector */}
          {showGardenList && (
            <div style={{
              background: "white", borderRadius: 14, marginTop: 12, overflow: "hidden",
              boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
            }}>
              {gardens.map((g, i) => {
                const sc = calcTotal(g.scores ?? {});
                return (
                  <div key={g.id}
                    onClick={() => { setActiveId(g.id); setShowGardenList(false); }}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "12px 16px", cursor: "pointer",
                      background: g.id === activeId ? "#fff0f6" : "white",
                      borderBottom: i < gardens.length - 1 ? "1px solid #f5f5f5" : "none",
                    }}>
                    <div>
                      <div style={{ fontWeight: 700, color: "#222", fontSize: 14 }}>
                        {g.id === activeId ? "▶ " : ""}{g.name || `${i + 1}園目`}
                      </div>
                      <div style={{ fontSize: 11, color: "#999", marginTop: 2 }}>{g.visitDate || "日付未設定"}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{
                        background: "#e91e8c", color: "white", borderRadius: 99,
                        padding: "3px 10px", fontSize: 13, fontWeight: 700,
                      }}>{sc}点</span>
                      {gardens.length > 1 && (
                        <button onClick={e => { e.stopPropagation(); deleteGarden(g.id); }}
                          style={{ background: "none", border: "none", color: "#ccc", fontSize: 16, cursor: "pointer" }}>✕</button>
                      )}
                    </div>
                  </div>
                );
              })}
              <div onClick={addGarden} style={{
                padding: "12px 16px", cursor: "pointer", color: "#e91e8c",
                fontWeight: 700, fontSize: 14, textAlign: "center",
                background: "#fff8fb", borderTop: "1px solid #fce4ec",
              }}>
                ＋ 新しい保育園を追加
              </div>
            </div>
          )}

          {/* Current garden info */}
          {!showGardenList && (
            <>
              <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input type="text" placeholder="🏡 保育園の名前" value={garden.name}
                  onChange={e => update(g => ({ ...g, name: e.target.value }))}
                  style={{
                    flex: 1, minWidth: 150, padding: "8px 12px", borderRadius: 10,
                    border: "none", background: "rgba(255,255,255,0.25)", color: "white",
                    fontSize: 14, outline: "none",
                  }} />
                <input type="date" value={garden.visitDate}
                  onChange={e => update(g => ({ ...g, visitDate: e.target.value }))}
                  style={{
                    padding: "8px 12px", borderRadius: 10, border: "none",
                    background: "rgba(255,255,255,0.25)", color: "white", fontSize: 14, outline: "none",
                  }} />
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 14, alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>
                    チェック {checkedCount}/{TOTAL_CHECKLIST} ({checkPct}%)
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.25)", borderRadius: 99, height: 6 }}>
                    <div style={{ height: 6, borderRadius: 99, background: "white", width: `${checkPct}%`, transition: "width 0.4s" }} />
                  </div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>総合点</div>
                  <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1 }}>
                    {totalScore}<span style={{ fontSize: 13, fontWeight: 400 }}>/{MAX_SCORE}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── TAB NAV ── */}
      <div style={{ background: "white", borderBottom: "1px solid #f0f0f0", position: "sticky", top: 0, zIndex: 90 }}>
        <div style={{ maxWidth: 600, margin: "0 auto", display: "flex" }}>
          {([
            { id: "checklist", label: "☑ チェック" },
            { id: "score", label: "⭐ 採点" },
            { id: "memo", label: "📝 メモ" },
            { id: "compare", label: "📊 比較" },
          ] as const).map(tab => (
            <button key={tab.id} onClick={() => setView(tab.id)} style={{
              flex: 1, padding: "12px 4px", border: "none", background: "transparent",
              color: view === tab.id ? "#e91e8c" : "#999",
              fontWeight: view === tab.id ? 700 : 400,
              fontSize: 12, cursor: "pointer",
              borderBottom: view === tab.id ? "2.5px solid #e91e8c" : "2.5px solid transparent",
              transition: "all 0.2s",
            }}>{tab.label}</button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "16px" }}>

        {/* ═══ CHECKLIST ═══ */}
        {view === "checklist" && (
          <>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8 }}>
              {CHECKLIST_CATEGORIES.map(cat => {
                const n = cat.items.filter((_, i) => garden.checked?.[`${cat.id}-${i}`]).length;
                const active = activeCheckCat === cat.id;
                return (
                  <button key={cat.id} onClick={() => setActiveCheckCat(cat.id)} style={{
                    flexShrink: 0, padding: "7px 13px", borderRadius: 99,
                    border: `2px solid ${cat.color}`,
                    background: active ? cat.color : "white",
                    color: active ? "white" : cat.color,
                    fontSize: 11, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
                  }}>
                    {cat.label.split(" ")[0]} {n}/{cat.items.length}
                  </button>
                );
              })}
            </div>

            {(() => {
              const cat = CHECKLIST_CATEGORIES.find(c => c.id === activeCheckCat)!;
              return (
                <div style={{
                  background: "white", borderRadius: 16, padding: 20, marginTop: 8,
                  boxShadow: `0 4px 20px ${cat.color}22`, border: `2px solid ${cat.color}33`,
                }}>
                  <h2 style={{ margin: "0 0 14px", fontSize: 15, color: cat.color, fontWeight: 700 }}>{cat.label}</h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {cat.items.map((item, idx) => {
                      const key = `${cat.id}-${idx}`;
                      const isChecked = !!garden.checked?.[key];
                      return (
                        <div key={idx}
                          onClick={() => update(g => ({ ...g, checked: { ...g.checked, [key]: !g.checked?.[key] } }))}
                          style={{
                            display: "flex", alignItems: "flex-start", gap: 12,
                            padding: "11px 14px", borderRadius: 12, cursor: "pointer",
                            background: isChecked ? `${cat.color}12` : "#f9f9f9",
                            border: `1.5px solid ${isChecked ? cat.color : "#eee"}`,
                            transition: "all 0.2s",
                          }}>
                          <div style={{
                            width: 21, height: 21, borderRadius: 6, flexShrink: 0, marginTop: 1,
                            border: `2px solid ${isChecked ? cat.color : "#ccc"}`,
                            background: isChecked ? cat.color : "white",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "all 0.2s",
                          }}>
                            {isChecked && <span style={{ color: "white", fontSize: 12 }}>✓</span>}
                          </div>
                          <span style={{
                            fontSize: 13, lineHeight: 1.5,
                            color: isChecked ? "#888" : "#222",
                            textDecoration: isChecked ? "line-through" : "none",
                          }}>{item}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* progress */}
            <div style={{ background: "white", borderRadius: 16, padding: 20, marginTop: 16, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
              <h2 style={{ margin: "0 0 14px", fontSize: 14, color: "#555", fontWeight: 700 }}>📊 カテゴリ別進捗</h2>
              {CHECKLIST_CATEGORIES.map(cat => {
                const n = cat.items.filter((_, i) => garden.checked?.[`${cat.id}-${i}`]).length;
                return (
                  <div key={cat.id} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3, color: "#777" }}>
                      <span>{cat.label}</span><span>{n}/{cat.items.length}</span>
                    </div>
                    <div style={{ background: "#f0f0f0", borderRadius: 99, height: 5 }}>
                      <div style={{ height: 5, borderRadius: 99, background: cat.color, width: `${Math.round(n / cat.items.length * 100)}%`, transition: "width 0.4s" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ═══ SCORE ═══ */}
        {view === "score" && (
          <>
            <div style={{
              background: "white", borderRadius: 20, padding: 24, marginBottom: 16,
              boxShadow: "0 4px 20px rgba(233,30,140,0.12)", display: "flex", alignItems: "center", gap: 20,
            }}>
              <ScoreRing score={totalScore} max={MAX_SCORE} size={90} color="#e91e8c" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 17, color: "#222" }}>{garden.name || "この保育園"}</div>
                <div style={{ fontSize: 12, color: "#888", marginTop: 3, marginBottom: 10 }}>100点満点</div>
                {SCORE_CATEGORIES.map(cat => {
                  const cs = cat.criteria.reduce((s, cr) => s + (Number(garden.scores?.[cr.id]) || 0), 0);
                  return (
                    <div key={cat.id} style={{ marginBottom: 6 }}>
                      <div style={{ fontSize: 10, color: "#aaa", marginBottom: 2 }}>{cat.label}</div>
                      <ScoreBar value={cs} max={cat.maxPoints} color={cat.color} />
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8 }}>
              {SCORE_CATEGORIES.map(cat => {
                const cs = cat.criteria.reduce((s, cr) => s + (Number(garden.scores?.[cr.id]) || 0), 0);
                const active = activeScoreCat === cat.id;
                return (
                  <button key={cat.id} onClick={() => setActiveScoreCat(cat.id)} style={{
                    flexShrink: 0, padding: "7px 13px", borderRadius: 99,
                    border: `2px solid ${cat.color}`,
                    background: active ? cat.color : "white",
                    color: active ? "white" : cat.color,
                    fontSize: 11, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
                  }}>
                    {cat.label.split(" ")[0]} {cs}/{cat.maxPoints}
                  </button>
                );
              })}
            </div>

            {(() => {
              const cat = SCORE_CATEGORIES.find(c => c.id === activeScoreCat)!;
              const cs = cat.criteria.reduce((s, cr) => s + (Number(garden.scores?.[cr.id]) || 0), 0);
              return (
                <div style={{
                  background: "white", borderRadius: 16, padding: 20, marginTop: 8,
                  boxShadow: `0 4px 20px ${cat.color}22`, border: `2px solid ${cat.color}33`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <h2 style={{ margin: 0, fontSize: 15, color: cat.color, fontWeight: 700 }}>{cat.label}</h2>
                    <span style={{ fontWeight: 700, color: cat.color, fontSize: 15 }}>{cs}/{cat.maxPoints}点</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {cat.criteria.map(cr => {
                      const val = Number(garden.scores?.[cr.id]) || 0;
                      return (
                        <div key={cr.id}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span style={{ fontSize: 13, color: "#333", fontWeight: 500 }}>{cr.label}</span>
                            <span style={{ fontSize: 14, fontWeight: 700, color: cat.color }}>
                              {val}<span style={{ fontSize: 11, color: "#aaa" }}>/{cr.max}</span>
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {Array.from({ length: cr.max + 1 }, (_, i) => (
                              <button key={i}
                                onClick={() => update(g => ({ ...g, scores: { ...g.scores, [cr.id]: i } }))}
                                style={{
                                  width: 32, height: 32, borderRadius: 8, border: "1.5px solid",
                                  borderColor: i <= val ? cat.color : "#e0e0e0",
                                  background: i === val ? cat.color : i < val ? `${cat.color}22` : "white",
                                  color: i === val ? "white" : i < val ? cat.color : "#ccc",
                                  fontSize: 12, fontWeight: i === val ? 700 : 400,
                                  cursor: "pointer", transition: "all 0.15s",
                                }}>{i}</button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {/* ═══ MEMO ═══ */}
        {view === "memo" && (
          <div style={{ background: "white", borderRadius: 16, padding: 20, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 15, color: "#555", fontWeight: 700 }}>📝 見学メモ</h2>
            <textarea
              value={garden.memo ?? ""}
              onChange={e => update(g => ({ ...g, memo: e.target.value }))}
              placeholder="気になったこと、質問したいこと、全体の感想などをメモしましょう…"
              style={{
                width: "100%", minHeight: 300, padding: 14, borderRadius: 12,
                border: "1.5px solid #eee", fontSize: 14, lineHeight: 1.7,
                outline: "none", color: "#333",
              }} />
            <div style={{ marginTop: 8, fontSize: 12, color: "#bbb", textAlign: "right" }}>
              {(garden.memo ?? "").length} 文字
            </div>
          </div>
        )}

        {/* ═══ COMPARE ═══ */}
        {view === "compare" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#333" }}>📊 志望順位ランキング</h2>
              <button onClick={addGarden} style={{
                background: "#e91e8c", color: "white", border: "none",
                borderRadius: 99, padding: "7px 14px", fontSize: 12, fontWeight: 700,
              }}>＋ 追加</button>
            </div>

            {rankedGardens.map((g, rank) => {
              const sc = calcTotal(g.scores ?? {});
              const pct = Math.round((sc / MAX_SCORE) * 100);
              const grade = pct >= 85 ? "S" : pct >= 70 ? "A" : pct >= 55 ? "B" : pct >= 40 ? "C" : "D";
              const gradeColor = pct >= 85 ? "#f9a825" : pct >= 70 ? "#43a047" : pct >= 55 ? "#1e88e5" : pct >= 40 ? "#8e24aa" : "#bbb";
              const chkN = Object.values(g.checked ?? {}).filter(Boolean).length;
              const medals = ["🥇", "🥈", "🥉"];
              return (
                <div key={g.id}
                  onClick={() => { setActiveId(g.id); setView("checklist"); }}
                  style={{
                    background: g.id === activeId ? "#fff0f8" : "white",
                    border: `2px solid ${g.id === activeId ? "#e91e8c" : "#f0f0f0"}`,
                    borderRadius: 16, padding: 16, marginBottom: 12, cursor: "pointer",
                    boxShadow: "0 2px 12px rgba(0,0,0,0.05)", transition: "all 0.2s",
                  }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ textAlign: "center", minWidth: 32 }}>
                      <div style={{ fontSize: rank < 3 ? 22 : 14, fontWeight: 800, color: rank < 3 ? gradeColor : "#bbb" }}>
                        {rank < 3 ? medals[rank] : `${rank + 1}位`}
                      </div>
                    </div>
                    <ScoreRing score={sc} max={MAX_SCORE} size={60} color="#e91e8c" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: "#222", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {g.name || `${rank + 1}園目`}
                      </div>
                      <div style={{ fontSize: 11, color: "#aaa", marginTop: 2 }}>{g.visitDate || "日付未設定"}</div>
                      <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
                        チェック {chkN}/{TOTAL_CHECKLIST} · メモ {(g.memo || "").length > 0 ? "あり" : "なし"}
                      </div>
                      <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                        {SCORE_CATEGORIES.map(cat => {
                          const cs = cat.criteria.reduce((s, cr) => s + (Number((g.scores ?? {})[cr.id]) || 0), 0);
                          return (
                            <div key={cat.id} style={{ flex: 1, background: "#f0f0f0", borderRadius: 99, height: 5, overflow: "hidden" }}>
                              <div style={{ height: 5, background: cat.color, width: `${Math.round(cs / cat.maxPoints * 100)}%`, borderRadius: 99 }} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div style={{
                      fontSize: 20, fontWeight: 800, color: gradeColor,
                      background: `${gradeColor}18`, borderRadius: 10,
                      width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{grade}</div>
                  </div>
                </div>
              );
            })}

            {gardens.length > 1 && (
              <div style={{ background: "white", borderRadius: 16, padding: 20, marginTop: 4, boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
                <h3 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 700, color: "#555" }}>カテゴリ別比較</h3>
                {SCORE_CATEGORIES.map(cat => (
                  <div key={cat.id} style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: cat.color, marginBottom: 6 }}>
                      {cat.label} <span style={{ color: "#aaa", fontWeight: 400 }}>(/{cat.maxPoints}点)</span>
                    </div>
                    {rankedGardens.map(g => {
                      const cs = cat.criteria.reduce((s, cr) => s + (Number((g.scores ?? {})[cr.id]) || 0), 0);
                      return (
                        <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                          <div style={{ fontSize: 11, color: "#888", minWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {g.name || "未入力"}
                          </div>
                          <div style={{ flex: 1, background: "#f5f5f5", borderRadius: 99, height: 10, overflow: "hidden" }}>
                            <div style={{ height: 10, background: cat.color, width: `${Math.round(cs / cat.maxPoints * 100)}%`, borderRadius: 99, transition: "width 0.5s" }} />
                          </div>
                          <span style={{ fontSize: 11, color: "#555", minWidth: 32, textAlign: "right" }}>{cs}点</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
