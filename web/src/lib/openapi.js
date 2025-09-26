export function parseEndpoints(spec) {
	if (!spec || !spec.paths) return [];
	const out = [];
	for (const [p, methods] of Object.entries(spec.paths)) {
		for (const [method, op] of Object.entries(methods)) {
			const known = ['get','post','put','delete','patch','head','options','trace'];
			if (!known.includes(method)) continue;
			const parameters = [...(methods.parameters || []), ...(op.parameters || [])];
			out.push({
				method: method.toUpperCase(),
				path: p,
				summary: op.summary,
				description: op.description,
				operationId: op.operationId,
				tags: op.tags || [],
				parameters,
				requestBody: op.requestBody,
				responses: op.responses,
			});
		}
	}
	return out.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
}

export function groupEndpointsByTag(endpoints) {
	const groups = new Map();
	endpoints.forEach((e) => {
		if (e.tags && e.tags.length) {
			e.tags.forEach((t) => {
				if (!groups.has(t)) groups.set(t, []);
				groups.get(t).push(e);
			});
		} else {
			const key = 'General';
			if (!groups.has(key)) groups.set(key, []);
			groups.get(key).push(e);
		}
	});
	return Array.from(groups.entries()).map(([tag, items]) => ({ tag, items: items.sort((a,b)=>a.path.localeCompare(b.path)) }));
}


