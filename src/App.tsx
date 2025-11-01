import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * BenchBuddy 8U — v7.8
 * - NEW: Manual Faceoff Override button (3rd button next to 1-Shift tweak & Undo)
 * - Lets you pick a forward for the next draw; shown in Next Up and used on Next Shift
 * - Clears automatically after that shift (or you can Clear it)
 * - Keeps your player-name sizes and layout as-is
 */

type PID = string;
type Line2F2D = { id: string; name: string; kind: "2F2D"; F: [PID, PID]; D: [PID, PID] };
type Line3F1D = { id: string; name: string; kind: "3F1D"; F: [PID, PID, PID]; D: [PID] };
type Line = Line2F2D | Line3F1D;
type Rotation = { id: string; name: string; order: string[] };

const NAME_FONT = 22;

const UI = {
  page: {
    padding: 12,
    fontFamily: "Inter, system-ui, sans-serif",
    background: "#f5f7fb",
    minHeight: "100vh",
  } as React.CSSProperties,
  card: {
    background: "#fff",
    borderRadius: 16,
    border: "1px solid #e3e6ef",
    padding: 14,
    boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
  } as React.CSSProperties,
  title: { fontSize: 28, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 },
  sub: {
    fontSize: 16,
    color: "#334155",
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
    fontWeight: 800,
  },
  note: { fontSize: 12, color: "#64748b" },
  btn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid #d7dbe7",
    background: "#fff",
    cursor: "pointer",
  } as React.CSSProperties,
  danger: {
    padding: "6px 10px",
    borderRadius: 10,
    border: "1px solid #ef4444",
    color: "#ef4444",
    background: "#fff",
    cursor: "pointer",
  } as React.CSSProperties,
  primaryWide: {
    padding: "16px 16px",
    borderRadius: 12,
    border: "1px solid #3b82f6",
    background: "#3b82f6",
    color: "#fff",
    cursor: "pointer",
    fontSize: 16,
    fontWeight: 700,
    width: "100%",
  } as React.CSSProperties,
  thirdBtn: {
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid #d7dbe7",
    background: "#fff",
    cursor: "pointer",
    width: "100%",
  } as React.CSSProperties,
  lineBox: (highlight = false, queued = false) =>
    ({
      background: "#fff",
      borderRadius: 18,
      border: highlight ? "2px solid #2563eb" : queued ? "2px solid #16a34a" : "1px solid #e5e7eb",
      padding: 14,
    } as React.CSSProperties),
  sameWidth: { width: "100%", maxWidth: 520 },
  alert: {
    position: "sticky" as const,
    top: 0,
    zIndex: 10,
    marginBottom: 10,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #f59e0b",
    background: "#fffbeb",
    color: "#92400e",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
};

/* ---------- Safe component to edit active rotation name ---------- */
function RotationNameEditor({
  rotations,
  activeRotationId,
  setRotations,
}: {
  rotations: Rotation[];
  activeRotationId: string;
  setRotations: React.Dispatch<React.SetStateAction<Rotation[]>>;
}) {
  const current = rotations.find((r) => r.id === activeRotationId);
  const [nameDraft, setNameDraft] = useState(current?.name ?? "");
  useEffect(() => {
    const cur = rotations.find((r) => r.id === activeRotationId);
    setNameDraft(cur?.name ?? "");
  }, [activeRotationId, rotations]);
  return (
    <input
      value={nameDraft}
      onChange={(e) => setNameDraft(e.target.value)}
      onBlur={() =>
        setRotations((rs) => rs.map((r) => (r.id !== activeRotationId ? r : { ...r, name: nameDraft })))
      }
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
      }}
      style={{ ...UI.btn, width: "100%", marginBottom: 8 }}
    />
  );
}

export default function App() {
  // ----- Roster -----
  const [players, setPlayers] = useState<{ id: PID; name: string }[]>([
    { id: "nicholas", name: "Nicholas" },
    { id: "hunter", name: "Hunter" },
    { id: "james", name: "James" },
    { id: "cyrus", name: "Cyrus" },
    { id: "micah", name: "Micah" },
    { id: "oli", name: "Oli" },
  ]);
  const byId = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p])), [players]);
  const nameOf = (pid: PID) => byId[pid]?.name || pid;

  // ----- Lines -----
  const [lines, setLines] = useState<Line[]>([
    { id: "L1", name: "Line 1 (Strong)", kind: "2F2D", F: ["nicholas", "james"], D: ["hunter", "cyrus"] },
    { id: "L2", name: "Line 2 (Support)", kind: "2F2D", F: ["micah", "nicholas"], D: ["cyrus", "oli"] },
    { id: "L3", name: "Line 3 (Balanced)", kind: "2F2D", F: ["hunter", "james"], D: ["micah", "oli"] },
    { id: "L4", name: "3-1 Variation", kind: "3F1D", F: ["hunter", "nicholas", "james"], D: ["cyrus"] },
  ]);
  const [specials, setSpecials] = useState<Line[]>([
    { id: "S1", name: "Goal Push – Primary", kind: "2F2D", F: ["nicholas", "hunter"], D: ["james", "cyrus"] },
    { id: "S2", name: "Speed / Pressure", kind: "2F2D", F: ["nicholas", "micah"], D: ["hunter", "james"] },
    { id: "S3", name: "O-Zone Draw Hold", kind: "2F2D", F: ["nicholas", "hunter"], D: ["james", "oli"] },
  ]);

  // ----- Rotations -----
  const [rotations, setRotations] = useState<Rotation[]>([{ id: "R1", name: "Main: 3 lines", order: ["L1", "L2", "L3"] }]);
  const [activeRotationId, setActiveRotationId] = useState("R1");
  const activeRotation = useMemo(
    () => rotations.find((r) => r.id === activeRotationId) || rotations[0],
    [rotations, activeRotationId]
  );

  const [rotIdx, setRotIdx] = useState(0);
  const [onIceId, setOnIceId] = useState<string | null>(activeRotation.order[0] || null);
  const [queuedId, setQueuedId] = useState<string | null>(null);
  const [resumeAfterSpecial, setResumeAfterSpecial] = useState<null | { nextIdx: number }>(null);

  // Tweak/override and UI state
  const [queuedOverride, setQueuedOverride] = useState<Line | null>(null);
  const [showTweakEditor, setShowTweakEditor] = useState(false);

  // NEW: Faceoff override UI state
  const [foOverride, setFoOverride] = useState<PID | null>(null);
  const [showFoPicker, setShowFoPicker] = useState(false);

  // History / stats
  const historyRef = useRef<PID[][]>([]);
  const [teamShifts, setTeamShifts] = useState(0);
  const [shiftCounts, setShiftCounts] = useState<Record<PID, number>>({});

  // Faceoff stats
  const [faceoffCounts, setFaceoffCounts] = useState<Record<PID, number>>({});

  // Breather
  const [breather, setBreather] = useState<Record<PID, number>>({});

  // On-ice actual (after breathers/tweak)
  const [onIceOverride, setOnIceOverride] = useState<Line | null>(null);

  // Track last faceoff taker (for On Ice display & undo)
  const [lastFaceoffTaker, setLastFaceoffTaker] = useState<PID | null>(null);

  // Equalizer alert visibility
  const [hideAlert, setHideAlert] = useState(false);

  const allIds = useMemo(() => players.map((p) => p.id), [players]);
  const getLine = (id?: string | null): Line | undefined =>
    !id ? undefined : lines.find((l) => l.id === id) || specials.find((s) => s.id === id);
  const isSpecial = (id: string) => specials.some((s) => s.id === id);
  const nextRotationId =
    activeRotation.order.length ? activeRotation.order[(rotIdx + 1) % activeRotation.order.length] : null;

  const playersOf = (L: Line): PID[] => (L.kind === "2F2D" ? [...L.F, ...L.D] : [...L.F, ...L.D]);

  // Choose faceoff taker from forwards (lowest FO count -> lowest shift count -> name)
  const chooseFaceoff = (L: Line): PID => {
    const forwards = L.F; // both kinds have F
    const elig = forwards.filter((pid) => (breather[pid] || 0) === 0);
    const pool = elig.length ? elig : forwards;
    const pick = [...pool].sort((a, b) => {
      const fa = faceoffCounts[a] || 0;
      const fb = faceoffCounts[b] || 0;
      if (fa !== fb) return fa - fb;
      const sa = shiftCounts[a] || 0;
      const sb = shiftCounts[b] || 0;
      if (sa !== sb) return sa - sb;
      return nameOf(a).localeCompare(nameOf(b));
    })[0];
    return pick;
  };

  // Substitute breathers by lowest-usage eligibles
  const subBreathers = (L: Line): Line => {
    const chosen = new Set(playersOf(L));
    const usageSorted = [...allIds].sort((a, b) => (shiftCounts[a] || 0) - (shiftCounts[b] || 0));
    const pick = (): PID => {
      const r = usageSorted.find((x) => !chosen.has(x) && (breather[x] || 0) === 0) || usageSorted[0] || players[0].id;
      chosen.add(r);
      return r;
    };
    if (L.kind === "2F2D") {
      const F: [PID, PID] = [...L.F] as any;
      const D: [PID, PID] = [...(L as Line2F2D).D] as any;
      if ((breather[F[0]] || 0) > 0) F[0] = pick();
      if ((breather[F[1]] || 0) > 0) F[1] = pick();
      if ((breather[D[0]] || 0) > 0) D[0] = pick();
      if ((breather[D[1]] || 0) > 0) D[1] = pick();
      return { ...L, F, D };
    } else {
      const F: [PID, PID, PID] = [...L.F] as any;
      const D: [PID] = [...(L as Line3F1D).D] as any;
      for (let i = 0; i < 3; i++) if ((breather[F[i]] || 0) > 0) F[i] = pick();
      if ((breather[D[0]] || 0) > 0) D[0] = pick();
      return { ...L, F, D };
    }
  };

  const computeNextLine = (): Line | undefined => {
    if (queuedOverride) return queuedOverride;
    const candId = queuedId || (resumeAfterSpecial ? activeRotation.order[resumeAfterSpecial.nextIdx] : nextRotationId);
    const base = getLine(candId);
    if (!base) return undefined;
    return subBreathers(base);
  };

  const predictedFaceoffForNext = (): PID | null => {
    const L = computeNextLine();
    if (!L) return null;
    // If a manual override is set and is a forward on that line, show it
    if (foOverride && L.F.includes(foOverride)) return foOverride;
    return chooseFaceoff(L);
  };

  const setLineOnIceByIdx = (newIdx: number) => {
    if (!activeRotation.order.length) return;
    const len = activeRotation.order.length;
    const id = activeRotation.order[(newIdx + len) % len];
    setRotIdx((newIdx + len) % len);
    setOnIceId(id);
  };

  const commitShift = (used: PID[], faceoffTaker: PID | null) => {
    historyRef.current.push(used);
    setTeamShifts((t) => t + 1);
    setShiftCounts((prev) => {
      const c = { ...prev };
      used.forEach((pid) => (c[pid] = (c[pid] || 0) + 1));
      return c;
    });
    if (faceoffTaker) {
      setFaceoffCounts((prev) => ({ ...prev, [faceoffTaker]: (prev[faceoffTaker] || 0) + 1 }));
    }
    setBreather((b) => {
      const out = { ...b };
      Object.keys(out).forEach((k) => {
        if (out[k] > 0) out[k] -= 1;
      });
      return out;
    });
    try {
      (navigator as any).vibrate?.(15);
    } catch {}
    setHideAlert(false);
  };

  const queueLine = (id: string) => {
    setQueuedId((prev) => (prev === id ? null : id));
    setQueuedOverride(null);
    setShowTweakEditor(false);
    setShowFoPicker(false);
  };

  const nextShift = () => {
    let applied: Line | undefined;

    if (queuedOverride) {
      applied = queuedOverride;
      setQueuedOverride(null);
      setQueuedId(null);
      setOnIceId(applied.id);
    } else if (queuedId) {
      const base = getLine(queuedId)!;
      applied = subBreathers(base);
      if (isSpecial(queuedId)) {
        if (activeRotation.order.length)
          setResumeAfterSpecial({ nextIdx: (rotIdx + 1) % activeRotation.order.length });
      } else {
        const idx = activeRotation.order.indexOf(queuedId);
        if (idx >= 0) setRotIdx(idx);
      }
      setOnIceId(queuedId);
      setQueuedId(null);
    } else if (resumeAfterSpecial) {
      const id = activeRotation.order[resumeAfterSpecial.nextIdx];
      applied = subBreathers(getLine(id)!);
      setLineOnIceByIdx(resumeAfterSpecial.nextIdx);
      setResumeAfterSpecial(null);
    } else if (nextRotationId) {
      applied = subBreathers(getLine(nextRotationId)!);
      setLineOnIceByIdx(rotIdx + 1);
    }

    if (!applied) {
      const cur = getLine(onIceId || undefined);
      if (!cur) return;
      applied = subBreathers(cur);
    }

    // Faceoff: manual override if valid, else auto-choice
    let fo: PID | null = null;
    if (foOverride && applied.F.includes(foOverride)) {
      fo = foOverride;
    } else {
      fo = chooseFaceoff(applied);
    }
    setLastFaceoffTaker(fo);

    setOnIceOverride(applied);
    commitShift(playersOf(applied), fo);

    // clear FO override after it’s used
    setFoOverride(null);
    setShowFoPicker(false);
  };

  const undoLast = () => {
    const hist = historyRef.current;
    if (!hist.length) return;
    const last = hist.pop()!;
    setTeamShifts((t) => Math.max(0, t - 1));
    setShiftCounts((prev) => {
      const c = { ...prev };
      last.forEach((pid) => (c[pid] = Math.max(0, (c[pid] || 0) - 1)));
      return c;
    });
    if (lastFaceoffTaker && last.includes(lastFaceoffTaker)) {
      setFaceoffCounts((prev) => ({
        ...prev,
        [lastFaceoffTaker]: Math.max(0, (prev[lastFaceoffTaker] || 0) - 1),
      }));
      setLastFaceoffTaker(null);
    }
    setHideAlert(false);
  };

  const pct = (id: PID) => (teamShifts ? Math.round(((shiftCounts[id] || 0) / teamShifts) * 100) : 0);
  const sittingFor = (line: Line | undefined | null) => {
    if (!line) return "—";
    const set = new Set(playersOf(line));
    return players.filter((p) => !set.has(p.id)).map((p) => p.name).join(", ") || "—";
  };

  // ----- Equalizer alert (20% below team-average target) -----
  const targetPct = useMemo(() => Math.round((4 / Math.max(1, players.length)) * 100), [players.length]);
  const alertInfo = useMemo(() => {
    if (teamShifts < 3) return null;
    let worst: { id: PID; p: number } | null = null;
    for (const p of players) {
      const pp = pct(p.id);
      if (!worst || pp < worst.p) worst = { id: p.id, p: pp };
    }
    if (!worst) return null;
    if (worst.p < Math.round(targetPct * 0.8)) return { id: worst.id, p: worst.p };
    return null;
  }, [players, teamShifts, shiftCounts, targetPct]);

  // ====== UI: shared line card ======
  const LineCard: React.FC<{
    line?: Line;
    highlight?: boolean;
    queued?: boolean;
    onClick?: () => void;
    compactTitle?: boolean;
    faceoffPid?: PID | null;
  }> = ({ line, highlight, queued, onClick, compactTitle, faceoffPid }) => {
    if (!line) return <div style={{ ...UI.lineBox(false, false), ...UI.sameWidth }}>—</div>;
    const title = (
      <div style={{ textAlign: "center", fontWeight: 800, fontSize: compactTitle ? 18 : 20, marginBottom: 8 }}>
        {line.name}
      </div>
    );
    const faceoffLine =
      faceoffPid ? (
        <div style={{ ...UI.note, textAlign: "center", marginBottom: 6 }}>
          Faceoff: <b>{nameOf(faceoffPid)}</b>
        </div>
      ) : null;

    if (line.kind === "2F2D") {
      const [fl, fr] = line.F;
      const [dl, dr] = line.D;
      return (
        <button onClick={onClick} style={{ ...UI.lineBox(!!highlight, !!queued), ...UI.sameWidth }}>
          {title}
          {faceoffLine}
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr auto", rowGap: 12, columnGap: 20 }}>
            <div style={{ gridColumn: 2, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>
              {nameOf(fl)}
            </div>
            <div style={{ gridColumn: 3, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>
              {nameOf(fr)}
            </div>
            <div style={{ gridColumn: 2, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>
              {nameOf(dl)}
            </div>
            <div style={{ gridColumn: 3, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>
              {nameOf(dr)}
            </div>
          </div>
          {queued && <div style={{ marginTop: 8, fontSize: 12, color: "#16a34a", textAlign: "center" }}>Queued</div>}
        </button>
      );
    }
    const [fl, fc, fr] = line.F;
    const [dc] = line.D;
    return (
      <button onClick={onClick} style={{ ...UI.lineBox(!!highlight, !!queued), ...UI.sameWidth }}>
        {title}
        {faceoffLine}
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr 1fr auto", rowGap: 12, columnGap: 20 }}>
          <div style={{ gridColumn: 2, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>{nameOf(fl)}</div>
          <div style={{ gridColumn: 3, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>{nameOf(fc)}</div>
          <div style={{ gridColumn: 4, fontSize: NAME_FONT, fontWeight: 800, justifySelf: "center" }}>{nameOf(fr)}</div>
        </div>
        <div style={{ fontSize: NAME_FONT, fontWeight: 800, textAlign: "center", marginTop: 8 }}>{nameOf(dc)}</div>
        {queued && <div style={{ marginTop: 8, fontSize: 12, color: "#16a34a", textAlign: "center" }}>Queued</div>}
      </button>
    );
  };

  // ===== Inline tweak editor =====
  const TweakEditor: React.FC<{ base: Line; onCancel: () => void; onSave: (L: Line) => void }> = ({
    base,
    onCancel,
    onSave,
  }) => {
    const [tmp, setTmp] = useState<Line>(JSON.parse(JSON.stringify(base)) as Line);
    const pick = (label: string, value: PID, set: (id: PID) => void) => (
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <div style={{ width: 36, fontSize: 12, color: "#64748b" }}>{label}</div>
        <select value={value} onChange={(e) => set(e.target.value)} style={UI.btn}>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
    );
    return (
      <div style={{ ...UI.card, marginTop: 10 }}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>1-Shift tweak</div>
        {tmp.kind === "2F2D" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {pick("F-L", tmp.F[0], (v) => setTmp({ ...(tmp as Line2F2D), F: [v, tmp.F[1]] } as Line))}
            {pick("F-R", tmp.F[1], (v) => setTmp({ ...(tmp as Line2F2D), F: [tmp.F[0], v] } as Line))}
            {pick("D-L", (tmp as Line2F2D).D[0], (v) =>
              setTmp({ ...(tmp as Line2F2D), D: [v, (tmp as Line2F2D).D[1]] } as Line)
            )}
            {pick("D-R", (tmp as Line2F2D).D[1], (v) =>
              setTmp({ ...(tmp as Line2F2D), D: [(tmp as Line2F2D).D[0], v] } as Line)
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {pick("F-L", tmp.F[0], (v) => setTmp({ ...(tmp as Line3F1D), F: [v, tmp.F[1], tmp.F[2]] } as Line))}
            {pick("F-C", tmp.F[1], (v) => setTmp({ ...(tmp as Line3F1D), F: [tmp.F[0], v, tmp.F[2]] } as Line))}
            {pick("F-R", tmp.F[2], (v) => setTmp({ ...(tmp as Line3F1D), F: [tmp.F[0], tmp.F[1], v] } as Line))}
            {pick("D", (tmp as Line3F1D).D[0], (v) => setTmp({ ...(tmp as Line3F1D), D: [v] } as Line))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button
            style={{ ...UI.btn, borderColor: "#16a34a", color: "#16a34a" }}
            onClick={() => {
              const clone: Line = JSON.parse(JSON.stringify(tmp));
              clone.id = "TMP";
              clone.name = base.name + " (tweak)";
              onSave(clone);
            }}
          >
            Save tweak
          </button>
          <button style={UI.btn} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    );
  };

  // ----- Menu state -----
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<"edit" | "stats">("edit");

  const deletePlayer = (pid: PID) => {
    setPlayers((ps) => ps.filter((p) => p.id !== pid));
    const fallback = players.find((p) => p.id !== pid)?.id;
    if (!fallback) return;
    const fix = (arr: Line[]) =>
      arr.map((L) =>
        L.kind === "2F2D"
          ? ({
              ...L,
              F: [L.F[0] === pid ? fallback : L.F[0], L.F[1] === pid ? fallback : L.F[1]] as [PID, PID],
              D: [
                (L as Line2F2D).D[0] === pid ? fallback : (L as Line2F2D).D[0],
                (L as Line2F2D).D[1] === pid ? fallback : (L as Line2F2D).D[1],
              ] as [PID, PID],
            } as Line)
          : ({
              ...L,
              F: [
                (L as Line3F1D).F[0] === pid ? fallback : (L as Line3F1D).F[0],
                (L as Line3F1D).F[1] === pid ? fallback : (L as Line3F1D).F[1],
                (L as Line3F1D).F[2] === pid ? fallback : (L as Line3F1D).F[2],
              ] as [PID, PID, PID],
              D: [(L as Line3F1D).D[0] === pid ? fallback : (L as Line3F1D).D[0]],
            } as Line)
      );
    setLines(fix);
    setSpecials(fix);
  };

  /** RosterRow with local draft state + commit on blur/Enter */
  const RosterRow: React.FC<{ pid: PID; name: string }> = ({ pid, name }) => {
    const [draft, setDraft] = useState(name);
    useEffect(() => setDraft(name), [name]);
    const commit = (val: string) =>
      setPlayers((ps) => ps.map((x) => (x.id === pid ? { ...x, name: val } : x)));

    return (
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              (e.currentTarget as HTMLInputElement).blur();
            }
          }}
          style={{ ...UI.btn, width: "100%" }}
        />
        <div style={{ display: "flex", gap: 4 }}>
          <button
            title="+1 breather"
            style={{ ...UI.btn, padding: "4px 6px" }}
            onClick={() => setBreather((b) => ({ ...b, [pid]: Math.max(b[pid] || 0, 1) }))}
          >
            +1
          </button>
          <button
            title="+2 breather"
            style={{ ...UI.btn, padding: "4px 6px" }}
            onClick={() => setBreather((b) => ({ ...b, [pid]: Math.max(b[pid] || 0, 2) }))}
          >
            +2
          </button>
          <div style={{ fontSize: 12, color: "#64748b", minWidth: 44, textAlign: "center" }}>
            {breather[pid] || 0}
          </div>
        </div>
        <button style={UI.danger} onClick={() => deletePlayer(pid)}>
          Delete
        </button>
      </div>
    );
  };

  /** LineEditor with local draft for line.name + commit on blur/Enter */
  const LineEditor: React.FC<{ line: Line; onChange: (L: Line) => void; onDelete: () => void }> = ({
    line,
    onChange,
    onDelete,
  }) => {
    const [nameDraft, setNameDraft] = useState(line.name);
    useEffect(() => setNameDraft(line.name), [line.name]);

    const pick = (label: string, value: PID, set: (id: PID) => void) => (
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <div style={{ width: 28, fontSize: 12, color: "#64748b" }}>{label}</div>
        <select value={value} onChange={(e) => set(e.target.value)} style={UI.btn}>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
    );

    return (
      <div style={{ ...UI.card }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => onChange({ ...line, name: nameDraft } as Line)}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
            }}
            style={{ ...UI.btn, width: "70%" }}
          />
        </div>
        {line.kind === "2F2D" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {pick("F-L", line.F[0], (v) => onChange({ ...(line as Line2F2D), F: [v, line.F[1]] } as Line))}
            {pick("F-R", line.F[1], (v) => onChange({ ...(line as Line2F2D), F: [line.F[0], v] } as Line))}
            {pick("D-L", (line as Line2F2D).D[0], (v) =>
              onChange({ ...(line as Line2F2D), D: [v, (line as Line2F2D).D[1]] } as Line)
            )}
            {pick("D-R", (line as Line2F2D).D[1], (v) =>
              onChange({ ...(line as Line2F2D), D: [(line as Line2F2D).D[0], v] } as Line)
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {pick("F-L", line.F[0], (v) => onChange({ ...(line as Line3F1D), F: [v, line.F[1], line.F[2]] } as Line))}
            {pick("F-C", line.F[1], (v) => onChange({ ...(line as Line3F1D), F: [line.F[0], v, line.F[2]] } as Line))}
            {pick("F-R", line.F[2], (v) => onChange({ ...(line as Line3F1D), F: [line.F[0], line.F[1], v] } as Line))}
            {pick("D", (line as Line3F1D).D[0], (v) => onChange({ ...(line as Line3F1D), D: [v] } as Line))}
          </div>
        )}
        <div style={{ marginTop: 8 }}>
          <button style={UI.danger} onClick={onDelete}>
            Delete
          </button>
        </div>
      </div>
    );
  };

  // ===== Render =====
  return (
    <div style={UI.page}>
      {/* Equalizer banner */}
      {!hideAlert && alertInfo && (
        <div style={UI.alert}>
          <div>
            Low ice for <b>{nameOf(alertInfo.id)}</b>: {alertInfo.p}% (team target ≈ {targetPct}%)
          </div>
          <button style={UI.btn} onClick={() => setHideAlert(true)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={UI.title}>
          <span>🏒</span>
          <span>BenchBuddy 8U</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={activeRotationId} onChange={(e) => setActiveRotationId(e.target.value)} style={UI.btn}>
            {rotations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button style={UI.btn} onClick={() => setMenuOpen(true)}>
            ☰
          </button>
        </div>
      </div>

      {/* ON ICE + NEXT UP */}
      <div style={{ ...UI.card, marginBottom: 12 }}>
        <div style={{ display: "grid", gap: 12 }}>
          <div>
            <div style={{ ...UI.sub, marginBottom: 6 }}>On Ice</div>
            <LineCard
              line={onIceOverride || getLine(onIceId || undefined)}
              faceoffPid={lastFaceoffTaker}
            />
            <div style={{ fontSize: 13, marginTop: 8 }}>
              <span style={UI.sub}>Sitting (On-Ice): </span>
              <b>{sittingFor(onIceOverride || getLine(onIceId || undefined))}</b>
            </div>
          </div>

          <div>
            <div style={{ ...UI.sub, marginTop: 6, marginBottom: 6 }}>Next Up</div>
            <LineCard
              line={computeNextLine()}
              queued={!!(queuedId || queuedOverride)}
              compactTitle
              faceoffPid={predictedFaceoffForNext()}
            />
            <div style={{ fontSize: 13, marginTop: 8 }}>
              <span style={UI.sub}>Sitting (Queued): </span>
              <b>{sittingFor(computeNextLine())}</b>
            </div>

            <div style={{ marginTop: 10 }}>
              <button style={UI.primaryWide} onClick={nextShift}>
                Next Shift →
              </button>
            </div>

            {/* Three side-by-side controls */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 8,
                marginTop: 10,
              }}
            >
              <button
                style={UI.thirdBtn}
                onClick={() => {
                  const base = computeNextLine() || getLine(onIceId || undefined);
                  if (!base) return;
                  setQueuedOverride(null);
                  setShowFoPicker(false);
                  setShowTweakEditor((s) => !s);
                }}
              >
                1-Shift tweak
              </button>

              <button
                style={UI.thirdBtn}
                onClick={() => {
                  const L = computeNextLine();
                  if (!L) return;
                  setShowTweakEditor(false);
                  setShowFoPicker((s) => !s);
                }}
              >
                Faceoff override
              </button>

              <button style={UI.thirdBtn} onClick={undoLast}>
                Undo last
              </button>
            </div>

            {/* Faceoff picker (inline) */}
            {showFoPicker && (
              <div style={{ ...UI.card, marginTop: 10 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Choose faceoff taker</div>
                {(() => {
                  const L = computeNextLine();
                  if (!L) return <div style={UI.note}>No line queued.</div>;
                  const forwards = L.F;
                  return (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      {forwards.map((pid) => (
                        <button
                          key={pid}
                          style={{
                            ...UI.btn,
                            borderColor: foOverride === pid ? "#2563eb" : "#d7dbe7",
                            background: foOverride === pid ? "#eaf2ff" : "#fff",
                            fontWeight: 700,
                          }}
                          onClick={() => setFoOverride(pid)}
                        >
                          {nameOf(pid)}
                        </button>
                      ))}
                      <button
                        style={{ ...UI.btn, gridColumn: "1 / -1" }}
                        onClick={() => {
                          setFoOverride(null);
                          setShowFoPicker(false);
                        }}
                      >
                        Clear override
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            {showTweakEditor && (
              <TweakEditor
                base={computeNextLine() || (getLine(onIceId || undefined) as Line)}
                onCancel={() => setShowTweakEditor(false)}
                onSave={(L) => {
                  setQueuedOverride(L);
                  setQueuedId(null);
                  setShowTweakEditor(false);
                }}
              />
            )}

            {(queuedId || queuedOverride) && (
              <div style={{ marginTop: 8 }}>
                <button
                  style={{ ...UI.btn, width: "100%" }}
                  onClick={() => {
                    setQueuedId(null);
                    setQueuedOverride(null);
                    setShowTweakEditor(false);
                    setFoOverride(null);
                    setShowFoPicker(false);
                  }}
                >
                  Clear queue
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Situational */}
      <div style={{ ...UI.card, marginBottom: 12 }}>
        <div style={{ ...UI.sub, marginBottom: 6 }}>Situational</div>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>Specialty Lines</div>
        <div style={{ display: "grid", gap: 8 }}>
          {specials.map((S) => (
            <LineCard key={S.id} line={S} queued={queuedId === S.id} onClick={() => queueLine(S.id)} compactTitle />
          ))}
        </div>
        {resumeAfterSpecial && (
          <div style={{ marginTop: 8, fontSize: 12, color: "#1d4ed8" }}>
            Will resume: {getLine(activeRotation.order[resumeAfterSpecial.nextIdx])?.name}
          </div>
        )}
      </div>

      {/* Regular rotation */}
      <div style={UI.card}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={UI.sub}>Regular Rotation</div>
            <div style={{ fontWeight: 800 }}>Lines – tap to queue</div>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          {activeRotation.order.map((id) => (
            <LineCard key={id} line={getLine(id)} queued={queuedId === id} onClick={() => queueLine(id)} />
          ))}
          {!activeRotation.order.length && <div style={{ color: "#64748b" }}>No lines yet — add some in the menu.</div>}
        </div>
      </div>

      {/* Slide-out Menu */}
      {menuOpen && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.25)", zIndex: 50 }}
          onClick={() => setMenuOpen(false)}
        >
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: 400,
              background: "#fff",
              padding: 12,
              overflowY: "auto",
              boxShadow: "0 0 20px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontWeight: 800 }}>Menu</div>
              <button style={UI.btn} onClick={() => setMenuOpen(false)}>
                Close
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <button
                style={{ ...UI.btn, background: menuTab === "edit" ? "#eaf2ff" : "#fff" }}
                onClick={() => setMenuTab("edit")}
              >
                Edit
              </button>
              <button
                style={{ ...UI.btn, background: menuTab === "stats" ? "#eaf2ff" : "#fff" }}
                onClick={() => setMenuTab("stats")}
              >
                Stats
              </button>
            </div>

            {menuTab === "stats" ? (
              <div>
                <div style={{ ...UI.sub, marginBottom: 6 }}>Shift counts • % ice • Faceoffs</div>
                <div style={{ display: "grid", gap: 6 }}>
                  {players.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        border: "1px solid #e5e7eb",
                        borderRadius: 10,
                        padding: "6px 8px",
                      }}
                    >
                      <span>{p.name}</span>
                      <span>
                        <b>{shiftCounts[p.id] || 0}</b> • {pct(p.id)}% • FO: <b>{faceoffCounts[p.id] || 0}</b>
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button
                    style={UI.btn}
                    onClick={() => {
                      historyRef.current = [];
                      setTeamShifts(0);
                      setShiftCounts({});
                      setFaceoffCounts({});
                      setLastFaceoffTaker(null);
                      setHideAlert(false);
                    }}
                  >
                    Reset counts
                  </button>
                  <button
                    style={UI.danger}
                    onClick={() => {
                      // Full reset (game)
                      historyRef.current = [];
                      setTeamShifts(0);
                      setShiftCounts({});
                      setFaceoffCounts({});
                      setBreather({});
                      setQueuedId(null);
                      setQueuedOverride(null);
                      setOnIceOverride(null);
                      setResumeAfterSpecial(null);
                      setRotIdx(0);
                      const first = (rotations.find((r) => r.id === activeRotationId) || rotations[0])?.order[0] || null;
                      setOnIceId(first);
                      setShowTweakEditor(false);
                      setShowFoPicker(false);
                      setFoOverride(null);
                      setLastFaceoffTaker(null);
                      setHideAlert(false);
                    }}
                  >
                    Reset game
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Roster */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontWeight: 800 }}>Roster</div>
                  <button
                    style={UI.btn}
                    onClick={() => {
                      const nid = `p${Date.now().toString().slice(-5)}`;
                      setPlayers((ps) => [...ps, { id: nid, name: "New Player" }]);
                    }}
                  >
                    + Player
                  </button>
                </div>
                <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                  {players.map((p) => (
                    <RosterRow key={p.id} pid={p.id} name={p.name} />
                  ))}
                </div>

                {/* Rotations */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontWeight: 800 }}>Rotations</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      style={UI.btn}
                      onClick={() => {
                        const rid = `R${Date.now().toString().slice(-4)}`;
                        setRotations((rs) => [...rs, { id: rid, name: "New Rotation", order: [] }]);
                        setActiveRotationId(rid);
                      }}
                    >
                      + Rotation
                    </button>
                    {rotations.length > 1 && (
                      <button
                        style={UI.danger}
                        onClick={() => {
                          setRotations((rs) => rs.filter((r) => r.id !== activeRotationId));
                          const fallback = rotations.find((r) => r.id !== activeRotationId)?.id;
                          if (fallback) setActiveRotationId(fallback);
                        }}
                      >
                        Delete Active
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={UI.sub as any}>Active:</span>
                  <select value={activeRotationId} onChange={(e) => setActiveRotationId(e.target.value)} style={UI.btn}>
                    {rotations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Active rotation name editor */}
                <RotationNameEditor
                  rotations={rotations}
                  activeRotationId={activeRotationId}
                  setRotations={setRotations}
                />

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                  {rotations
                    .find((r) => r.id === activeRotationId)
                    ?.order.map((id) => (
                      <span key={id} style={{ ...UI.btn }}>
                        {getLine(id)?.name || id}
                        <button
                          style={{ marginLeft: 8 }}
                          onClick={() =>
                            setRotations((rs) =>
                              rs.map((r) => (r.id !== activeRotationId ? r : { ...r, order: r.order.filter((x) => x !== id) }))
                            )
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                  {lines
                    .filter((l) => !(rotations.find((r) => r.id === activeRotationId)?.order.includes(l.id)))
                    .map((l) => (
                      <button
                        key={l.id}
                        style={UI.btn}
                        onClick={() =>
                          setRotations((rs) =>
                            rs.map((r) => (r.id !== activeRotationId ? r : { ...r, order: [...r.order, l.id] }))
                          )
                        }
                      >
                        + {l.name}
                      </button>
                    ))}
                </div>

                {/* Lines */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontWeight: 800 }}>Lines</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      style={UI.btn}
                      onClick={() =>
                        setLines((ls) => [
                          ...ls,
                          {
                            id: `L${Date.now().toString().slice(-4)}`,
                            name: "New 2F2D",
                            kind: "2F2D",
                            F: [players[0]?.id || "p1", players[1]?.id || "p2"],
                            D: [players[2]?.id || "p3", players[3]?.id || "p4"],
                          },
                        ])
                      }
                    >
                      + 2F2D
                    </button>
                    <button
                      style={UI.btn}
                      onClick={() =>
                        setLines((ls) => [
                          ...ls,
                          {
                            id: `L${Date.now().toString().slice(-4)}`,
                            name: "New 3F1D",
                            kind: "3F1D",
                            F: [players[0]?.id || "p1", players[1]?.id || "p2", players[2]?.id || "p3"],
                            D: [players[3]?.id || "p4"],
                          },
                        ])
                      }
                    >
                      + 3F1D
                    </button>
                  </div>
                </div>
                <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                  {lines.map((l) => (
                    <LineEditor
                      key={l.id}
                      line={l}
                      onChange={(L) => setLines((ls) => ls.map((x) => (x.id === l.id ? (L as Line) : x)))}
                      onDelete={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
                    />
                  ))}
                </div>

                {/* Specialty lines */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontWeight: 800 }}>Specialty Lines</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      style={UI.btn}
                      onClick={() =>
                        setSpecials((ss) => [
                          ...ss,
                          {
                            id: `S${Date.now().toString().slice(-4)}`,
                            name: "New Special 2F2D",
                            kind: "2F2D",
                            F: [players[0]?.id || "p1", players[1]?.id || "p2"],
                            D: [players[2]?.id || "p3", players[3]?.id || "p4"],
                          },
                        ])
                      }
                    >
                      + 2F2D
                    </button>
                    <button
                      style={UI.btn}
                      onClick={() =>
                        setSpecials((ss) => [
                          ...ss,
                          {
                            id: `S${Date.now().toString().slice(-4)}`,
                            name: "New Special 3F1D",
                            kind: "3F1D",
                            F: [players[0]?.id || "p1", players[1]?.id || "p2", players[2]?.id || "p3"],
                            D: [players[3]?.id || "p4"],
                          },
                        ])
                      }
                    >
                      + 3F1D
                    </button>
                  </div>
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {specials.map((l) => (
                    <LineEditor
                      key={l.id}
                      line={l}
                      onChange={(L) => setSpecials((ss) => ss.map((x) => (x.id === l.id ? (L as Line) : x)))}
                      onDelete={() => setSpecials((ss) => ss.filter((x) => x.id !== l.id))}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
