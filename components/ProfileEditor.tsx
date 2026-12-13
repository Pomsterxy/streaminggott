'use client';
import { useState } from 'react';
import { post } from '@/lib/client';
import { GENRES, MOODS, TOPICS, NOGOS } from '@/lib/interests';

type Interests = { g: string[]; m: string[]; tp: string[]; no: string[] };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function InterestChips({ value, onChange }: { value: Interests; onChange: (v: Interests) => void }) {
  const groups: [keyof Interests, string[], string][] = [['g', GENRES, 'Genres'], ['m', MOODS, 'Stimmungen'], ['tp', TOPICS, 'Themen'], ['no', NOGOS, 'No-Gos: werden nie vorgeschlagen']];
  const flip = (k: keyof Interests, v: string) => {
    const a = value[k].includes(v) ? value[k].filter(x => x !== v) : [...value[k], v];
    onChange({ ...value, [k]: a });
  };
  return <>{groups.map(([k, arr, lab]) => (
    <div className="pg" key={k}>
      <div className="lab">{lab}</div>
      <div className="chips wrap">{arr.map(v => <button key={v} className={`chip ${k === 'no' ? 'no' : ''}`} aria-pressed={value[k].includes(v)} onClick={() => flip(k, v)}>{cap(v)}</button>)}</div>
    </div>
  ))}</>;
}

export function InterestEditor({ initial }: { initial: Interests }) {
  const [v, setV] = useState(initial);
  const [state, setState] = useState('');
  const change = async (n: Interests) => {
    setV(n); setState('Speichert …');
    try { await post('/api/settings', { interests: n }); setState('Gespeichert'); } catch { setState('Nicht gespeichert, bitte erneut tippen'); }
  };
  return <><InterestChips value={v} onChange={change} /><p className="note" style={{ marginTop: 6 }}>{state || 'Danach richten sich deine Tipps unter Entdecken › Für dich.'}</p></>;
}

export function ServiceEditor({ services }: { services: { key: string; name: string; color: string; active: boolean; price: number }[] }) {
  const [list, setList] = useState(services);
  const save = async (n: typeof list) => {
    setList(n);
    await post('/api/settings', { services: Object.fromEntries(n.map(s => [s.key, s.active])), prices: Object.fromEntries(n.map(s => [s.key, s.price])) }).catch(() => {});
  };
  const sum = list.filter(s => s.active).reduce((a, s) => a + (s.price || 0), 0);
  return (
    <>
      <div className="set">
        {list.map((s, i) => (
          <div className="sr" key={s.key}>
            <span className="svc" style={{ color: 'var(--ink)', fontSize: 15 }}><i style={{ background: s.color }} />{s.name}</span>
            <input type="number" step="0.01" min="0" inputMode="decimal" aria-label={`Preis ${s.name}`} disabled={!s.active} style={{ opacity: s.active ? 1 : .4 }}
              defaultValue={s.price.toFixed(2)} onBlur={e => { const p = parseFloat(e.target.value.replace(',', '.')); if (!isNaN(p) && p >= 0) save(list.map((x, j) => j === i ? { ...x, price: p } : x)); }} />
            <button className="sw" role="switch" aria-checked={s.active} aria-label={`${s.name} abonniert`} onClick={() => save(list.map((x, j) => j === i ? { ...x, active: !x.active } : x))} />
          </div>
        ))}
      </div>
      <p className="note">Abos zusammen: {sum.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })} im Monat. Kostenlos immer dabei: YouTube, ARD, ZDF, arte, 3sat.</p>
    </>
  );
}

export function SpoilerToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
      <span>Spoiler-Schutz<div className="cs" style={{ fontSize: 13 }}>Bilder und Titel ungesehener Folgen unscharf</div></span>
      <button className="sw" role="switch" aria-checked={on} aria-label="Spoiler-Schutz" onClick={() => { setOn(!on); post('/api/settings', { spoiler: !on }).catch(() => setOn(on)); }} />
    </div>
  );
}

/** Allgemeiner Schalter für eine Einstellung (true/false). */
export function SettingToggle({ name, label, sub, initial }: { name: string; label: string; sub?: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <div className="sr" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
      <span>{label}{sub && <div className="cs" style={{ fontSize: 13 }}>{sub}</div>}</span>
      <button className="sw" role="switch" aria-checked={on} aria-label={label} onClick={() => { setOn(!on); post('/api/settings', { [name]: !on }).catch(() => setOn(on)); }} />
    </div>
  );
}
