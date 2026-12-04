import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useApi } from '../hooks';
import type { Subject } from '../api';

const practice = [
  ['Chapter practice', '/bank'],
  ['Year-wise practice', '/practice/years'],
  ['Incorrect questions', '/practice?progress=incorrect&title=Incorrect questions'],
  ['Unattempted questions', '/practice?progress=unattempted&title=Unattempted questions'],
  ['Revision mode', '/practice?progress=revision&title=Revision'],
  ['Random practice', '/practice?random=true&limit=25&title=Random practice'],
  ['Mock tests', '/mocks'],
] as const;

const performance = [['Overall analytics', '/'], ['Subject and chapter performance', '/performance'], ['Revision tracker', '/performance#revision']] as const;
const manage = [['Research coverage', '/coverage'], ['Question admin', '/admin'], ['Settings and backup', '/settings']] as const;

function Item({ to, children }: { to: string; children: React.ReactNode }) {
  const loc = useLocation();
  const active = to === loc.pathname + loc.search || (to === '/' ? loc.pathname === '/' : false);
  return (
    <NavLink to={to} className={`block rounded px-2.5 py-1.5 text-sm ${active ? 'bg-olive-soft font-medium text-ink' : 'text-muted hover:bg-sunken hover:text-ink'}`}>
      {children}
    </NavLink>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const t = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.setItem('theme', t); setDark(!dark);
  };
  return (
    <button className="btn text-sm" onClick={toggle} aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <span aria-hidden="true">{dark ? '☀' : '☾'}</span> {dark ? 'Light mode' : 'Dark mode'}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mt-5"><p className="mb-1 px-2.5 text-xs font-semibold text-muted">{title}</p>{children}</div>;
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { data: subjects } = useApi<Subject[]>('/taxonomy');
  const [expanded, setExpanded] = useState<number | null>(null);
  const loc = useLocation();

  const nav = (
    <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-8" onClick={e => (e.target as HTMLElement).closest('a') && setOpen(false)}>
      <Group title="Overview"><Item to="/">Dashboard</Item><Item to="/search">Search</Item></Group>
      <Group title="Question bank">
        {subjects?.map(s => (
          <div key={s.id}>
            <div className="flex items-center">
              <Item to={`/practice?subjectId=${s.id}&title=${encodeURIComponent(s.name)}`}><span className="flex-1">{s.name}</span></Item>
              <button aria-label={`${expanded === s.id ? 'Collapse' : 'Expand'} ${s.name}`} aria-expanded={expanded === s.id}
                onClick={() => setExpanded(expanded === s.id ? null : s.id)} className="ml-auto rounded px-2 py-1 text-xs text-muted hover:bg-sunken">
                {expanded === s.id ? '−' : '+'}
              </button>
            </div>
            {expanded === s.id && (
              <div className="ml-3 border-l border-line pl-2">
                {s.chapters.map(c => (
                  <Item key={c.id} to={`/practice?chapterId=${c.id}&title=${encodeURIComponent(`${s.name} › ${c.name}`)}`}>
                    <span className="flex justify-between gap-2"><span>{c.name}</span><span className="tabular-nums">{c.count || ''}</span></span>
                  </Item>
                ))}
              </div>
            )}
          </div>
        ))}
      </Group>
      <Group title="Practice">{practice.map(([l, to]) => <Item key={to} to={to}>{l}</Item>)}</Group>
      <Group title="Performance">{performance.map(([l, to]) => <Item key={to} to={to}>{l}</Item>)}</Group>
      <Group title="Manage">{manage.map(([l, to]) => <Item key={to} to={to}>{l}</Item>)}</Group>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur lg:hidden">
        <button className="btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="sidebar">Menu</button>
        <span className="font-semibold">CAPF PYQ Master</span>
        <span className="ml-auto"><ThemeToggle /></span>
      </header>
      <aside id="sidebar" className={`${open ? 'fixed inset-x-0 bottom-0 top-14 z-20 flex flex-col bg-paper' : 'hidden'} lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-line`}>
        <div className="hidden shrink-0 px-5 pb-1 pt-5 lg:block">
          <p className="text-lg font-semibold leading-tight">CAPF PYQ Master</p>
          <p className="text-xs text-muted">CAPF Paper I, CDS GK and CSE Prelims GS I</p>
          <div className="mt-3"><ThemeToggle /></div>
        </div>
        {nav}
      </aside>
      <main key={loc.pathname} className="min-w-0 px-4 py-6 sm:px-8 lg:py-8"><Outlet /></main>
    </div>
  );
}
