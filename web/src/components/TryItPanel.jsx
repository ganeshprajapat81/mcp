import React, { useMemo, useState } from 'react';

function groupParameters(params = []) {
	const byIn = { path: [], query: [], header: [], cookie: [] };
	params.forEach((p) => {
		if (byIn[p.in]) byIn[p.in].push(p);
	});
	return byIn;
}

export default function TryItPanel({ endpoint, spec, onResult }) {
	const [pathValues, setPathValues] = useState({});
	const [queryValues, setQueryValues] = useState({});
	const [headerValues, setHeaderValues] = useState({});
	const [bodyValue, setBodyValue] = useState('');
	const [baseUrl, setBaseUrl] = useState('');
	const [insecureTLS, setInsecureTLS] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);

	const params = useMemo(() => groupParameters(endpoint.parameters || []), [endpoint]);

	async function onSubmit(e) {
		e.preventDefault();
		setError(null);
		setLoading(true);
		try {
			const headers = { ...headerValues };
			let body = undefined;
			if (bodyValue && endpoint.requestBody) {
				try {
					body = JSON.parse(bodyValue);
				} catch {
					body = bodyValue; // treat as raw string
				}
			}
			const request = {
				method: endpoint.method,
				pathTemplate: endpoint.path,
				pathParams: pathValues,
				query: queryValues,
				headers,
				body,
				baseUrl: baseUrl || undefined,
				insecureTLS,
			};
			const resp = await fetch('/proxy', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(request),
			});
			const data = await resp.json();
			onResult?.({ request, response: data });
		} catch (e) {
			setError(e.message);
		} finally {
			setLoading(false);
		}
	}

	return (
		<form onSubmit={onSubmit} className="">
			{params.path.length > 0 && (
				<div className="mb-3">
					<div className="text-uppercase small text-muted fw-semibold">Path params</div>
					<div className="row g-2 mt-1">
						{params.path.map((p) => (
							<div className="col-sm-6" key={p.name}>
								<label className="form-label">{p.name} {p.required && <span className="text-danger">*</span>}</label>
								<input className="form-control" value={pathValues[p.name] || ''} onChange={(e) => setPathValues((s) => ({ ...s, [p.name]: e.target.value }))} />
								{p.description && <div className="form-text">{p.description}</div>}
							</div>
						))}
					</div>
				</div>
			)}

			{params.query.length > 0 && (
				<div className="mb-3">
					<div className="text-uppercase small text-muted fw-semibold">Query params</div>
					<div className="row g-2 mt-1">
						{params.query.map((p) => (
							<div className="col-sm-6" key={p.name}>
								<label className="form-label">{p.name} {p.required && <span className="text-danger">*</span>}</label>
								<input className="form-control" value={queryValues[p.name] || ''} onChange={(e) => setQueryValues((s) => ({ ...s, [p.name]: e.target.value }))} />
								{p.description && <div className="form-text">{p.description}</div>}
							</div>
						))}
					</div>
				</div>
			)}

			{params.header.length > 0 && (
				<div className="mb-3">
					<div className="text-uppercase small text-muted fw-semibold">Headers</div>
					<div className="row g-2 mt-1">
						{params.header.map((p) => (
							<div className="col-sm-6" key={p.name}>
								<label className="form-label">{p.name} {p.required && <span className="text-danger">*</span>}</label>
								<input className="form-control" value={headerValues[p.name] || ''} onChange={(e) => setHeaderValues((s) => ({ ...s, [p.name]: e.target.value }))} />
								{p.description && <div className="form-text">{p.description}</div>}
							</div>
						))}
					</div>
				</div>
			)}

			<div className="grid gap-2 sm:grid-cols-2">
				<label className="text-sm">
					<div className="mb-1 font-medium">Base URL override</div>
					<input className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="https://api.example.com" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
					<div className="mt-1 text-xs text-slate-500">Defaults to servers[0].url from OpenAPI</div>
				</label>
				<label className="text-sm inline-flex items-center gap-2">
					<input type="checkbox" checked={insecureTLS} onChange={(e) => setInsecureTLS(e.target.checked)} />
					<span>Allow insecure TLS (self-signed)</span>
				</label>
			</div>

			{endpoint.requestBody && (
				<div className="mb-3">
					<label className="form-label">Body (JSON)</label>
					<textarea rows={8} value={bodyValue} onChange={(e) => setBodyValue(e.target.value)} className="form-control font-monospace" placeholder={`{\n  "key": "value"\n}`} />
				</div>
			)}

			{error && <div className="text-danger small">{error}</div>}

			<div className="d-flex align-items-center gap-2">
				<button disabled={loading} type="submit" className="btn btn-primary btn-sm">
					{loading ? 'Sending…' : 'Send request'}
				</button>
				{endpoint?.operationId && (
					<div className="small text-muted">operationId: <span className="font-monospace">{endpoint.operationId}</span></div>
				)}
			</div>
		</form>
	);
}


