'use client';
import { useRouter } from 'next/navigation';
import { IBack } from './icons';
export default function BackButton() {
  const r = useRouter();
  return <button className="ib back" aria-label="Zurück" onClick={() => (history.length > 1 ? r.back() : r.push('/'))}><IBack /></button>;
}
