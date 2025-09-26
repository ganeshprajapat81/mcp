import React, { useEffect, useMemo, useState } from 'react';
import { AlignLeft, BookOpen, Moon, PlayCircle, Search, Server, Sun } from 'lucide-react';
import { parseEndpoints, groupEndpointsByTag } from './lib/openapi';
import ChatDocs from './components/ChatDocs.jsx';
import TryItPanel from './components/TryItPanel.jsx';
import Guides from './pages/Guides.jsx';
import Home from './pages/Home.jsx';
import Sidebar from './components/Sidebar.jsx';

export default function App() {
	const [spec, setSpec] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [selected, setSelected] = useState(null);
	const [messages, setMessages] = useState([]);
	const [filter, setFilter] = useState('');
	const [searchResults, setSearchResults] = useState([]);

	useEffect(() => {
		(async () => {
			try {
				setLoading(true);
				const res = await fetch('/openapi.json');
				const data = await res.json();
				setSpec(data);
				setLoading(false);
			} catch (e) {
				setError(e.message);
				setLoading(false);
			}
		})();
	}, []);

	const endpoints = useMemo(() => (spec ? parseEndpoints(spec) : []), [spec]);
	const filtered = useMemo(() => {
		if (!filter) return endpoints;
		const q = filter.toLowerCase();
		return endpoints.filter((e) =>
			[e.method, e.path, e.summary || '', e.operationId || ''].join(' ').toLowerCase().includes(q)
		);
	}, [endpoints, filter]);

	const groups = useMemo(() => groupEndpointsByTag(filtered), [filtered]);

	function handleTryResult({ request, response }) {
		setMessages((prev) => [
			...prev,
			{ role: 'user', type: 'request', content: request },
			{ role: 'assistant', type: 'response', content: response },
		]);
	}

	const [tab, setTab] = useState('home');
	const [dark, setDark] = useState(false);

	return (
		<div className={dark ? 'bg-dark text-light' : ''}>
			<nav className={`navbar navbar-expand-lg ${dark ? 'navbar-dark bg-dark' : 'navbar-light bg-white border-bottom'}`}>
				<div className="container-fluid">
					<a className="navbar-brand d-flex align-items-center" href="#" onClick={(e)=>{e.preventDefault(); setTab('home');}}>
						<Server size={20} className="me-2 text-primary" /> API Docs
					</a>
					<button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav" aria-controls="nav" aria-expanded="false" aria-label="Toggle navigation">
						<span className="navbar-toggler-icon"></span>
					</button>
					<div className="collapse navbar-collapse" id="nav">
						<ul className="navbar-nav me-3 mb-2 mb-lg-0">
							<li className="nav-item"><a className={`nav-link ${tab==='home'?'active':''}`} href="#" onClick={(e)=>{e.preventDefault(); setTab('home');}}>Home</a></li>
							<li className="nav-item"><a className={`nav-link ${tab==='docs'?'active':''}`} href="#" onClick={(e)=>{e.preventDefault(); setTab('docs');}}>API Reference</a></li>
							<li className="nav-item"><a className={`nav-link ${tab==='guides'?'active':''}`} href="#" onClick={(e)=>{e.preventDefault(); setTab('guides');}}>Guides</a></li>
						</ul>
						<div className="ms-auto me-3 position-relative" style={{minWidth:'320px'}}>
							<div className="input-group">
								<span className="input-group-text"><Search size={16} /></span>
								<input className="form-control" placeholder="Search endpoints (AI)…" value={filter} onChange={async (e)=>{
									const v = e.target.value; setFilter(v);
									if (!v) { setSearchResults([]); return; }
									try {
										const resp = await fetch('/mcp/tools/search', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ q: v })});
										const data = await resp.json();
										setSearchResults(data.results || []);
									} catch { setSearchResults([]); }
								}} />
							</div>
							{searchResults.length > 0 && (
								<div className="dropdown-menu show w-100" style={{maxHeight:'50vh', overflow:'auto'}}>
									{searchResults.map((r, idx) => (
										<button key={idx} className="dropdown-item d-flex align-items-center" onClick={() => { setSelected({ method: r.method, path: r.path }); setFilter(''); setSearchResults([]); setTab('docs'); }}>
											<span className="badge bg-secondary me-2">{r.method}</span>
											<span className="me-2">{r.path}</span>
											<small className="text-muted">{r.summary}</small>
										</button>
									))}
								</div>
							)}
						</div>
						<button className={`btn btn-sm ${dark?'btn-outline-light':'btn-outline-secondary'}`} onClick={()=>setDark(v=>!v)}>{dark ? 'Light' : 'Dark'}</button>
					</div>
				</div>
			</nav>

			<div className="container-fluid py-3">
				<div className="row g-3">
						<div className="col-12 col-lg-3">
							<div className="d-flex align-items-center text-muted small mb-2 sticky-top bg-body py-2" style={{top: '70px'}}><AlignLeft size={14} className="me-2"/> API Reference</div>
							<div className="border rounded overflow-auto" style={{maxHeight:'70vh'}}>
							{loading && <div className="p-2 text-muted">Loading spec…</div>}
							{error && <div className="p-2 text-danger">{error}</div>}
							{!loading && !error && <Sidebar groups={groups} selected={selected} onSelect={setSelected} />}
						</div>
					</div>
					<div className="col-12 col-lg-9">
						{tab === 'home' ? (
							<Home />
						) : tab === 'guides' ? (
							<Guides />
						) : (
							<>
								<ChatDocs spec={spec} selected={selected} messages={messages} />
								{selected && (
									<div className="card mt-3">
										<div className="card-header fw-semibold"><PlayCircle size={16} className="me-2 text-primary"/>Try this endpoint</div>
										<div className="card-body">
											<TryItPanel endpoint={selected} spec={spec} onResult={handleTryResult} />
										</div>
									</div>
								)}
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}


