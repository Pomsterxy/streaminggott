// Erscheint sofort beim Wechsel zwischen Bereichen, bis die Seite da ist.
export default function LoadingScreen() {
  return (
    <div aria-busy="true" aria-label="Lädt">
      <div className="hd"><div><div className="skl" style={{ width: 150, height: 34 }} /><div className="skl" style={{ width: 200, height: 14, marginTop: 8 }} /></div></div>
      <div className="skel"><div /><div /><div /></div>
    </div>
  );
}
