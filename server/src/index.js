import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';
import fetch from 'node-fetch';
import http from 'http';
import https from 'https';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

const ROOT_DIR = '/var/www/html/mcp';
const OPENAPI_PATH = path.join(ROOT_DIR, 'api-docs.yaml');

let openapiDoc = null;
function loadOpenApi() {
	try {
		const raw = fs.readFileSync(OPENAPI_PATH, 'utf8');
		openapiDoc = yaml.load(raw);
		return openapiDoc;
	} catch (err) {
		console.error('Failed to load OpenAPI file:', err.message);
		openapiDoc = null;
		return null;
	}
}

// Load at startup
loadOpenApi();

app.get('/healthz', (_req, res) => {
	res.json({ ok: true });
});

app.get('/openapi.json', (_req, res) => {
	if (!openapiDoc) loadOpenApi();
	if (!openapiDoc) return res.status(500).json({ error: 'OpenAPI not available' });
	res.json(openapiDoc);
});

app.get('/openapi.yaml', (_req, res) => {
	try {
		const raw = fs.readFileSync(OPENAPI_PATH, 'utf8');
		res.type('text/yaml').send(raw);
	} catch (e) {
		res.status(500).json({ error: 'Failed to read YAML' });
	}
});

// Swagger UI (classic docs for comparison) - loads from /openapi.json
app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(null, { swaggerOptions: { url: '/openapi.json' } })
);
// Proxy calls to local MCP server
app.post('/mcp/tools/search', async (req, res) => {
	try {
		const upstream = await fetch('http://localhost:5058/tools/search', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(req.body || {}),
		});
		res.status(upstream.status).send(await upstream.text());
	} catch (e) {
		res.status(500).json({ error: 'mcp search failed', details: e.message });
	}
});

app.get('/mcp/tools/search', async (req, res) => {
	try {
		const q = req.query.q || '';
		const upstream = await fetch(`http://localhost:5058/tools/search?q=${encodeURIComponent(String(q))}`);
		res.status(upstream.status).send(await upstream.text());
	} catch (e) {
		res.status(500).json({ error: 'mcp search failed', details: e.message });
	}
});


function interpolatePath(pathTemplate, pathParams = {}) {
	let interpolated = pathTemplate;
	for (const [key, value] of Object.entries(pathParams)) {
		interpolated = interpolated.replace(new RegExp(`{${key}}`, 'g'), encodeURIComponent(String(value)));
	}
	return interpolated;
}

function buildQueryString(query = {}) {
	const params = new URLSearchParams();
	Object.entries(query).forEach(([k, v]) => {
		if (v === undefined || v === null) return;
		if (Array.isArray(v)) {
			v.forEach((item) => params.append(k, String(item)));
		} else if (typeof v === 'object') {
			params.append(k, JSON.stringify(v));
		} else {
			params.append(k, String(v));
		}
	});
	const qs = params.toString();
	return qs ? `?${qs}` : '';
}

// Generic proxy to "try" endpoints from the UI
app.post('/proxy', async (req, res) => {
	try {
		if (!openapiDoc) loadOpenApi();
		const {
			method = 'GET',
			pathTemplate,
			pathParams = {},
			query = {},
			headers = {},
			body,
			baseUrl,
			insecureTLS = false,
		} = req.body || {};

		if (!pathTemplate) {
			return res.status(400).json({ error: 'pathTemplate is required' });
		}

		const serverUrl = baseUrl || (openapiDoc && openapiDoc.servers && openapiDoc.servers[0] && openapiDoc.servers[0].url) || '';
		if (!serverUrl) {
			return res.status(400).json({ error: 'No base URL available. Provide baseUrl or define servers[0].url in OpenAPI.' });
		}

		const url = new URL(serverUrl.replace(/\/$/, '') + interpolatePath(pathTemplate, pathParams) + buildQueryString(query));

		const safeHeaders = Object.fromEntries(
			Object.entries(headers || {}).filter(([k]) => !['host', 'content-length'].includes(String(k).toLowerCase()))
		);

		const fetchInit = {
			method: String(method || 'GET').toUpperCase(),
			headers: safeHeaders,
		};
		if (body !== undefined && body !== null && fetchInit.method !== 'GET' && fetchInit.method !== 'HEAD') {
			if (typeof body === 'string') {
				fetchInit.body = body;
			} else {
				fetchInit.body = JSON.stringify(body);
				if (!fetchInit.headers['content-type']) fetchInit.headers['content-type'] = 'application/json';
			}
		}

		if (insecureTLS && url.protocol === 'https:') {
			fetchInit.agent = new https.Agent({ rejectUnauthorized: false });
		}
		const upstream = await fetch(url.toString(), fetchInit);
		const respText = await upstream.text();
		const contentType = upstream.headers.get('content-type') || '';
		let parsedBody = respText;
		if (contentType.includes('application/json')) {
			try { parsedBody = JSON.parse(respText); } catch {}
		}

		const responseHeaders = {};
		upstream.headers.forEach((v, k) => { responseHeaders[k] = v; });

		res.status(upstream.status).json({
			status: upstream.status,
			statusText: upstream.statusText,
			headers: responseHeaders,
			data: parsedBody,
			raw: contentType.includes('application/json') ? undefined : respText,
			url: url.toString(),
		});
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Proxy request failed', details: err.message });
	}
});

// Serve built web UI
const WEB_DIST = path.join(ROOT_DIR, 'web', 'dist');
if (fs.existsSync(WEB_DIST)) {
	app.use(express.static(WEB_DIST));
	app.get('*', (_req, res) => {
		res.sendFile(path.join(WEB_DIST, 'index.html'));
	});
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
	console.log(`Server listening on http://localhost:${PORT}`);
	console.log(`Swagger UI at http://localhost:${PORT}/docs`);
});


