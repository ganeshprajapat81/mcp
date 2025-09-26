import React from 'react';

export default function Home() {
	return (
		<div className="rounded-lg border bg-white p-6">
			<h2 className="text-xl font-bold">Welcome to Your API Docs</h2>
			<p className="mt-2 text-slate-700">A modern, searchable, and interactive documentation experience with chat-style explanations and a built-in Try It runner.</p>

			<div className="mt-6 grid gap-4 md:grid-cols-2">
				<div className="rounded-lg border bg-white p-4">
					<h3 className="text-lg font-semibold">Unlock the Power of Your API</h3>
					<ul className="mt-2 list-disc pl-5 text-slate-700">
						<li>Search endpoints and read concise summaries</li>
						<li>Run requests via the Try It panel</li>
						<li>View responses inline in a chat timeline</li>
					</ul>
				</div>
				<div className="rounded-lg border bg-white p-4">
					<h3 className="text-lg font-semibold">Core Features</h3>
					<ul className="mt-2 list-disc pl-5 text-slate-700">
						<li>Endpoints grouped by tags with quick navigation</li>
						<li>Guides written in Markdown</li>
						<li>Light/Dark mode toggle</li>
					</ul>
				</div>
			</div>

			<div className="mt-6 rounded-lg border bg-white p-4">
				<h3 className="text-lg font-semibold">Get Started</h3>
				<ol className="mt-2 list-decimal pl-5 text-slate-700">
					<li>Open API Reference and select an endpoint</li>
					<li>Fill parameters and hit Send in Try It</li>
					<li>Review the response below</li>
				</ol>
			</div>
		</div>
	);
}


