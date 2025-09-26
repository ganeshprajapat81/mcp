import React from 'react';

export default function Sidebar({ groups, selected, onSelect }) {
	return (
		<div className="list-group list-group-flush">
			{groups.map((g) => (
				<div key={g.tag} className="mb-2">
					<div className="px-3 py-2 text-uppercase small text-muted fw-semibold">{g.tag}</div>
					{g.items.map((e) => {
						const active = selected && selected.path === e.path && selected.method === e.method;
						return (
							<button key={`${e.method}:${e.path}`} onClick={() => onSelect(e)} className={`list-group-item list-group-item-action ${active ? 'active' : ''}`}>
								<span className="badge bg-secondary me-2">{e.method}</span>
								<span className="fw-semibold">{e.path}</span>
								{e.summary && <div className="small text-muted">{e.summary}</div>}
							</button>
						);
					})}
				</div>
			))}
		</div>
	);
}


