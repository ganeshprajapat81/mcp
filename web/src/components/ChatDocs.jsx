import React from 'react';

function SectionCard({ title, children }) {
	return (
		<div className="card mb-3">
			<div className="card-header fw-semibold">{title}</div>
			<div className="card-body">
				{children}
			</div>
		</div>
	);
}

export default function ChatDocs({ spec, selected, messages }) {
	const title = spec?.info?.title || 'API';
	const description = spec?.info?.description || 'Interactive documentation with request runner.';

	return (
		<div>
			<SectionCard title={`${title} • Docs`}>
				<div className="text-muted small mb-1">{description}</div>
			</SectionCard>

			{selected && (
				<SectionCard title={`${selected.method} ${selected.path}`}>
					{selected.summary && <div className="mb-2">{selected.summary}</div>}
					{selected.description && <div className="mb-2 text-muted" style={{whiteSpace:'pre-wrap'}}>{selected.description}</div>}
					{selected.parameters?.length > 0 && (
						<div>
							<div className="text-uppercase small text-muted fw-semibold">Parameters</div>
							<ul className="mt-2">
								{selected.parameters.map((p) => (
									<li key={`${p.in}:${p.name}`} className="mb-1">
										<span className="fw-semibold">{p.name}</span>
										<span className="text-muted"> ({p.in}{p.required ? ', required' : ''})</span>
										{p.schema?.type && <span className="text-muted"> • {p.schema.type}</span>}
										{p.description && <div className="text-muted small">{p.description}</div>}
									</li>
								))}
							</ul>
						</div>
					)}
				</SectionCard>
			)}

			{messages.map((m, idx) => (
				<div key={idx} className="card mb-3">
					<div className="card-header fw-semibold">{m.type === 'request' ? 'Sent request' : 'Response'}</div>
					<div className="card-body">
						<pre className="bg-dark text-light p-3 rounded small" style={{overflow:'auto'}}><code>{JSON.stringify(m.content, null, 2)}</code></pre>
					</div>
				</div>
			))}
		</div>
	);
}


