import React, { useEffect, useState } from 'react';
import { marked } from 'marked';
import howItWorksMd from '../content/how-it-works.md?raw';

export default function Guides() {
	const [html, setHtml] = useState('');
	useEffect(() => {
		setHtml(marked(howItWorksMd));
	}, []);
	return (
		<div className="rounded-lg border bg-white p-4">
			<div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: html }} />
		</div>
	);
}


