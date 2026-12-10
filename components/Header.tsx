export default function Header({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return <header className="hd"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{right}</header>;
}
