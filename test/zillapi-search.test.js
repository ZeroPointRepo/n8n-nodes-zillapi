// No network: the HTTP helper is a stub. Run with `npm test`.
const assert = require('node:assert/strict');
const test = require('node:test');
const { NodeHelpers } = require('n8n-workflow');
const { Zillapi } = require('../dist/nodes/Zillapi/Zillapi.node.js');

const BBOX = '-97.85,30.20,-97.65,30.35';
const description = new Zillapi().description;
const searchFields = description.properties.filter((p) =>
	p.displayOptions?.show?.resource?.includes('listing'),
);
const field = (name) => searchFields.find((p) => p.name === name);

async function runSearch(items, { continueOnFail = false } = {}) {
	const requests = [];
	const context = {
		getInputData: () => items.map(() => ({ json: {} })),
		getNodeParameter(name, index, fallback) {
			const values = {
				resource: 'listing',
				operation: 'search',
				listingStatus: 'for_sale',
				maxItems: 10,
				...items[index],
			};
			return name in values ? values[name] : fallback;
		},
		getNode: () => ({
			id: 'test',
			name: 'Zillapi',
			type: 'n8n-nodes-zillapi.zillapi',
			typeVersion: 1,
			position: [0, 0],
			parameters: {},
		}),
		continueOnFail: () => continueOnFail,
		helpers: {
			async httpRequestWithAuthentication(credential, options) {
				requests.push({ credential, options });
				return { data: [] };
			},
		},
	};
	const output = await new Zillapi().execute.call(context);
	return { requests, output: output[0] };
}

for (const [name, params] of Object.entries({
	'no location and no bbox': {},
	'location only': { location: 'Austin, TX' },
	'empty bbox': { location: '78704', listingFilters: { bbox: '' } },
	'blank bbox': { listingFilters: { bbox: '  ' } },
	'null bbox from an expression': { listingFilters: { bbox: null } },
})) {
	test(`rejects a search with ${name} before any request`, async () => {
		await assert.rejects(runSearch([params]), /Bounding Box is required/);
		const { requests } = await runSearch([params], { continueOnFail: true });
		assert.equal(requests.length, 0);
	});
}

test('sends a search with a bbox and no location', async () => {
	const { requests } = await runSearch([{ listingFilters: { bbox: BBOX } }]);
	assert.equal(requests.length, 1);
	assert.equal(requests[0].options.url, '/listings');
	assert.deepEqual(requests[0].options.qs, { status: 'for_sale', max_items: 10, bbox: BBOX });
});

test('sends location as well when a bbox is set', async () => {
	const { requests } = await runSearch([
		{ location: 'Austin, TX', listingFilters: { bbox: BBOX } },
	]);
	assert.equal(requests[0].options.qs.bbox, BBOX);
	assert.equal(requests[0].options.qs.location, 'Austin, TX');
});

test('continue-on-fail reports the bad item and still runs the good one', async () => {
	const { requests, output } = await runSearch(
		[{ location: 'Austin, TX' }, { listingFilters: { bbox: BBOX } }],
		{ continueOnFail: true },
	);
	assert.equal(requests.length, 1);
	assert.match(output[0].json.error, /Bounding Box is required/);
	assert.deepEqual(output[1].json, { data: [] });
});

test('the editor says bbox is required and location is only a label', () => {
	assert.equal(field('location').displayName, 'Location (Label Only)');
	assert.match(field('location').description, /label/);
	assert.equal(field('bboxNotice')?.type, 'notice');
	const bbox = field('listingFilters').options.find((o) => o.name === 'bbox');
	assert.match(bbox.description, /^Required/);
	assert.doesNotMatch(
		JSON.stringify(searchFields),
		/Alternative to Location|location or bounding box/i,
	);
});

test('workflows saved with 0.1.2 keep their values and raise no editor issue', () => {
	const parameters = {
		resource: 'listing',
		operation: 'search',
		location: 'Austin, TX',
		listingFilters: { bbox: BBOX, beds_min: 3 },
	};
	const node = {
		id: 'saved',
		name: 'Zillapi',
		type: 'n8n-nodes-zillapi.zillapi',
		typeVersion: 1,
		position: [0, 0],
		parameters,
	};
	const loaded = NodeHelpers.getNodeParameters(
		description.properties,
		parameters,
		true,
		false,
		node,
		description,
	);
	assert.equal(loaded.location, 'Austin, TX');
	assert.deepEqual(loaded.listingFilters, { bbox: BBOX, beds_min: 3 });
	const issues = NodeHelpers.getNodeParametersIssues(
		description.properties,
		{ ...node, parameters: loaded },
		description,
	);
	assert.equal(issues, null);
});
