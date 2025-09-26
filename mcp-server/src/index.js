import express from 'express';
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import fetch from 'node-fetch';
import https from 'https';

const app = express();
app.use(express.json());

const ROOT_DIR = '/var/www/html/mcp';
const OPENAPI_PATH = path.join(ROOT_DIR, 'api-docs.yaml');

function loadSpec() {
	try {
		const raw = fs.readFileSync(OPENAPI_PATH, 'utf8');
		return yaml.load(raw);
	} catch (e) {
		return null;
	}
}

// Minimal MCP-esque tool endpoints (HTTP for demo). Real MCP hosts these via stdio/websocket.
app.get('/tools/endpoints', (_req, res) => {
	const spec = loadSpec();
	if (!spec) return res.status(500).json({ error: 'Spec not found' });
	const tools = [];
	for (const [p, methods] of Object.entries(spec.paths || {})) {
		for (const [m, op] of Object.entries(methods)) {
			const known = ['get','post','put','delete','patch','head','options','trace'];
			if (!known.includes(m)) continue;
			tools.push({
				name: `${m.toUpperCase()} ${p}`,
				description: op.summary || op.description || '',
				operationId: op.operationId,
				path: p,
				method: m.toUpperCase(),
			});
		}
	}
	res.json({ tools });
});

// Execute a request against the API (proxy similar to /proxy on main server)
app.post('/tools/try-request', async (req, res) => {
    try {
        const spec = loadSpec();
        const { method, pathTemplate, pathParams = {}, query = {}, headers = {}, body, baseUrl, insecureTLS = false } = req.body || {};
        if (!method || !pathTemplate) return res.status(400).json({ error: 'method and pathTemplate are required' });
        const serverUrl = baseUrl || (spec?.servers?.[0]?.url || '');
        if (!serverUrl) return res.status(400).json({ error: 'No base URL available' });

        const interpolate = (tpl, params) => Object.entries(params).reduce((acc, [k, v]) => acc.replace(new RegExp(`{${k}}`, 'g'), encodeURIComponent(String(v))), tpl);
        const qs = new URLSearchParams(Object.entries(query).reduce((acc, [k, v]) => { if (v != null) acc[k] = String(v); return acc; }, {})).toString();
        const url = serverUrl.replace(/\/$/, '') + interpolate(pathTemplate, pathParams) + (qs ? `?${qs}` : '');

        const safeHeaders = Object.fromEntries(Object.entries(headers || {}).filter(([k]) => !['host', 'content-length'].includes(String(k).toLowerCase())));
        const init = { method: method.toUpperCase(), headers: safeHeaders };
        if (body != null && !['GET', 'HEAD'].includes(init.method)) {
            init.body = typeof body === 'string' ? body : JSON.stringify(body);
            if (!init.headers['content-type']) init.headers['content-type'] = 'application/json';
        }
        if (insecureTLS && url.startsWith('https://')) {
            init.agent = new https.Agent({ rejectUnauthorized: false });
        }

        const upstream = await fetch(url, init);
        const text = await upstream.text();
        const ct = upstream.headers.get('content-type') || '';
        let data = text;
        if (ct.includes('application/json')) { try { data = JSON.parse(text); } catch {} }
        const headersObj = {}; upstream.headers.forEach((v, k) => headersObj[k] = v);
        res.status(upstream.status).json({ status: upstream.status, statusText: upstream.statusText, headers: headersObj, data, raw: ct.includes('application/json') ? undefined : text, url });
    } catch (e) {
        res.status(500).json({ error: 'try-request failed', details: e.message });
    }
});

// Simple AI-like search over endpoints using weighted keyword scoring
function searchHandler(query, res) {
    try {
        const qstr = String(query || '').trim().toLowerCase();
        const spec = loadSpec();
        if (!spec) return res.status(500).json({ error: 'Spec not found' });
        const results = [];
        const tokens = qstr.split(/\s+/).filter(Boolean);
        for (const [p, methods] of Object.entries(spec.paths || {})) {
            for (const [m, op] of Object.entries(methods)) {
                const known = ['get','post','put','delete','patch','head','options','trace'];
                if (!known.includes(m)) continue;
                const hay = [p, op.summary || '', op.description || '', ...(op.tags || [])].join(' ').toLowerCase();
                let score = 0;
                if (qstr && hay.includes(qstr)) score += 10;
                tokens.forEach(t => {
                    if (!t) return;
                    if (p.toLowerCase().includes(t)) score += 4;
                    if ((op.summary || '').toLowerCase().includes(t)) score += 6;
                    if ((op.description || '').toLowerCase().includes(t)) score += 3;
                    if ((op.tags || []).some(tag => String(tag).toLowerCase().includes(t))) score += 5;
                });
                if (score > 0 || tokens.length === 0) {
                    results.push({ score, method: m.toUpperCase(), path: p, summary: op.summary || '', operationId: op.operationId || null, tags: op.tags || [] });
                }
            }
        }
        results.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
        res.json({ query: qstr, results: results.slice(0, 20) });
    } catch (e) {
        res.status(500).json({ error: 'search failed', details: e.message });
    }
}

app.post('/tools/search', (req, res) => {
    const { q } = req.body || {};
    return searchHandler(q, res);
});

app.get('/tools/search', (req, res) => {
    const q = req.query.q || '';
    return searchHandler(q, res);
});

app.get('/healthz', (_req, res) => res.json({ ok: true }));

const PORT = process.env.MCP_PORT || 5058;
app.listen(PORT, () => {
	console.log(`MCP server mock listening on http://localhost:${PORT}`);
});


