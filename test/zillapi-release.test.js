// Offline checks for the 0.1.3 release: help text, errors, README, package
// metadata and the example workflow. No network. Run with `npm test`.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { NodeApiError, NodeHelpers, NodeOperationError } = require('n8n-workflow');
const { Zillapi } = require('../dist/nodes/Zillapi/Zillapi.node.js');
const { ZillapiApi } = require('../dist/credentials/ZillapiApi.credentials.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const BBOX = '-97.85,30.20,-97.65,30.35';
const description = new Zillapi().description;
const credential = new ZillapiApi();

function helpTexts(value, out = []) {
	if (Array.isArray(value)) value.forEach((v) => helpTexts(v, out));
	else if (value && typeof value === 'object') {
		for (const [key, v] of Object.entries(value)) {
			if (
				['description', 'displayName', 'placeholder', 'hint', 'action', 'name'].includes(key) &&
				typeof v === 'string'
			)
				out.push(v);
			else helpTexts(v, out);
		}
	}
	return out;
}
const UI_TEXT = [
	...helpTexts(description),
	...helpTexts(credential.properties),
	credential.displayName,
];

test('help text has no prices, credit counts, field counts or cache wording', () => {
	assert.ok(UI_TEXT.length > 80);
	for (const text of UI_TEXT) {
		assert.doesNotMatch(
			text,
			/\b\d+\s*credits?\b|\bcredits? per\b|\(free\)|free credits|\$\s?\d|\b\d{3}\+|cache/i,
			text,
		);
	}
});

test('the credential help links to the pricing page and keeps the key format', () => {
	const key = credential.properties.find((p) => p.name === 'apiKey');
	assert.match(key.description, /https:\/\/zillapi\.com\/pricing\//);
	assert.match(key.description, /zk_/);
	assert.ok(credential.icon && credential.icon.light && credential.icon.dark);
});

function context(params, behaviour, continueOnFail = false) {
	const node = {
		id: 't',
		name: 'Zillapi',
		type: 'n8n-nodes-zillapi.zillapi',
		typeVersion: 1,
		position: [0, 0],
		parameters: {},
	};
	return {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, i, fallback) => (name in params ? params[name] : fallback),
		getNode: () => node,
		continueOnFail: () => continueOnFail,
		helpers: { httpRequestWithAuthentication: behaviour },
	};
}
const run = (params, behaviour, continueOnFail) =>
	new Zillapi().execute.call(context(params, behaviour, continueOnFail));
const byZpid = { resource: 'property', operation: 'getByZpid', zpid: '123' };

test('an HTTP failure becomes a NodeApiError that keeps the API message and code', async () => {
	const http = Object.assign(new Error('Request failed with status code 402'), {
		httpCode: '402',
		response: {
			status: 402,
			data: { error: { code: 'out_of_credits', message: 'Out of credits' } },
		},
	});
	await assert.rejects(
		run(byZpid, async () => {
			throw http;
		}),
		(e) => {
			assert.ok(e instanceof NodeApiError);
			assert.equal(e.httpCode, '402');
			assert.equal(e.description, 'Out of credits');
			assert.equal(e.context.itemIndex, 0);
			return true;
		},
	);
});

test('a NodeApiError from n8n passes through with its details', async () => {
	const node = {
		id: 'x',
		name: 'Zillapi',
		type: 'x',
		typeVersion: 1,
		position: [0, 0],
		parameters: {},
	};
	const original = new NodeApiError(node, {
		message: 'x',
		httpCode: '404',
		description: 'property_not_found',
	});
	await assert.rejects(
		run(byZpid, async () => {
			throw original;
		}),
		(e) => {
			assert.ok(e instanceof NodeApiError);
			assert.equal(e.httpCode, '404');
			assert.equal(e.description, 'property_not_found');
			return true;
		},
	);
});

test('a validation error stays a NodeOperationError with its message', async () => {
	await assert.rejects(
		run({ resource: 'listing', operation: 'search', location: 'Austin, TX' }, async () => ({})),
		(e) => {
			assert.ok(e instanceof NodeOperationError);
			assert.match(e.message, /Bounding Box is required/);
			return true;
		},
	);
});

test('continue on fail returns the error as an item', async () => {
	const [[item]] = await run(
		byZpid,
		async () => {
			throw new Error('boom');
		},
		true,
	);
	assert.deepEqual(item.json, { error: 'boom' });
});

test('README: NF wording, pricing link, no stale claims', () => {
	const readme = read('README.md');
	assert.match(
		readme,
		/A lookup or search with no match costs 1 credit; other failed calls are free\./,
	);
	assert.match(readme, /https:\/\/zillapi\.com\/pricing\//);
	assert.doesNotMatch(readme, /never charged|free credits|\b\d{3}\+|cache-served|Credits \|/i);
	for (const heading of [
		'## Installation',
		'## Credentials',
		'## Operations',
		'## Usage',
		'## Example workflows',
		'## Compatibility',
		'## License',
	]) {
		assert.ok(readme.includes(heading), heading);
	}
	assert.match(readme, /Requires n8n 1\.85\.0 or later \(from version 0\.2\.0 of this node\)\./);
});

test('account operations describe what each endpoint returns', () => {
	const ops = description.properties.find(
		(p) => p.name === 'operation' && p.displayOptions?.show?.resource?.includes('account'),
	).options;
	const desc = Object.fromEntries(ops.map((o) => [o.value, o.description]));
	assert.equal(desc.getMe, 'Account profile, plan and credit balance');
	assert.equal(desc.getUsage, 'Recent usage records');
});

test('package metadata meets the verification rules', () => {
	const pkg = JSON.parse(read('package.json'));
	assert.equal(pkg.dependencies, undefined, 'no runtime dependencies');
	assert.equal(pkg.license, 'MIT');
	assert.match(read('LICENSE'), /MIT License/);
	assert.equal(pkg.repository.url, 'git+https://github.com/ZeroPointRepo/n8n-nodes-zillapi.git');
	assert.ok(pkg.keywords.includes('n8n-community-node-package'));
	assert.match(pkg.name, /^n8n-nodes-/);
	assert.deepEqual(pkg.files, ['dist']);
	for (const file of [...pkg.n8n.nodes, ...pkg.n8n.credentials])
		assert.ok(fs.existsSync(path.join(ROOT, file)), file);
	assert.ok(fs.existsSync(path.join(ROOT, 'dist/nodes/Zillapi/zillapi.svg')));
	assert.match(pkg.devDependencies['@n8n/node-cli'], /^0\.(2[3-9]|[3-9]\d)\./);
});

test('node and credential code do not read env vars or files', () => {
	for (const file of ['nodes/Zillapi/Zillapi.node.ts', 'credentials/ZillapiApi.credentials.ts']) {
		assert.doesNotMatch(
			read(file),
			/process\.env|require\(|from 'fs'|from 'node:|readFile|writeFile/,
			file,
		);
	}
});

test('the example workflow loads with no parameter issues', () => {
	const wf = JSON.parse(read('examples/search-then-zestimate.json'));
	const names = new Set(wf.nodes.map((n) => n.name));
	for (const [from, out] of Object.entries(wf.connections)) {
		assert.ok(names.has(from));
		for (const link of out.main.flat()) assert.ok(names.has(link.node), link.node);
	}
	const ours = wf.nodes.filter((n) => n.type === 'n8n-nodes-zillapi.zillapi');
	assert.equal(ours.length, 2);
	for (const node of ours) {
		const loaded = NodeHelpers.getNodeParameters(
			description.properties,
			node.parameters,
			true,
			false,
			node,
			description,
		);
		assert.equal(
			NodeHelpers.getNodeParametersIssues(
				description.properties,
				{ ...node, parameters: loaded },
				description,
			),
			null,
			node.name,
		);
	}
	assert.equal(ours[0].parameters.listingFilters.bbox, BBOX);
	assert.equal(ours[1].parameters.zpid, '={{ $json.zpid }}');
});
