# n8n-nodes-zillapi

**Zillapi: Zillow property data for n8n.** Also available as an [MCP server](https://github.com/ZeroPointRepo/zillow-mcp) and [agent skills](https://github.com/ZeroPointRepo/zillow-skills).

This is an n8n community node for [Zillapi](https://zillapi.com): look up any US property by address, zillow.com URL or zpid and get price, Zestimate, photos, schools, taxes, price history and listing agent contact, or search for sale, for rent and sold listings, all from one node with one credential.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

## Installation

Follow the [installation guide for community nodes](https://docs.n8n.io/integrations/community-nodes/installation/):

1. In n8n, go to **Settings > Community Nodes**.
2. Select **Install**, enter `n8n-nodes-zillapi`, and confirm.

## Credentials

The node authenticates with a ZillAPI API key (it starts with `zk_`), sent as a bearer token:

1. Create an account at [zillapi.com/signup](https://zillapi.com/signup/). Plans and current prices: [zillapi.com/pricing](https://zillapi.com/pricing/).
2. Create an API key in the dashboard at [zillapi.com/app/keys](https://zillapi.com/app/keys).
3. In n8n, create a **Zillapi API** credential and paste the key.

n8n tests the credential with a call to the account endpoint (`GET /v1/me`).

## Operations

| Resource | Operation | What it does |
|---|---|---|
| Property | **Get by Address** | Full property record from a US street address |
| Property | **Get by URL** | Full property record from a pasted zillow.com link |
| Property | **Get by Zpid** | Full property record from a numeric Zillow property ID |
| Property | **Get Zestimate** | Just the Zestimate, rent Zestimate, tax assessed value and last sold price |
| Property | **Get Sub-Resource** | One slice of a record: photos, price history, tax history, schools, nearby, agent, open houses or facts |
| Listing | **Search** | For sale, for rent or sold listings in a bounding box, with filters |
| Account | **Get Profile / Get Usage** | Account plan, credit balance and usage |

The lookup operations accept a **Fields** option (comma-separated dotted paths like `zpid,price,zestimate,address.streetAddress`) that returns only those fields instead of the full record.

## Credits

Each operation uses credits from your ZillAPI plan; current costs are on [zillapi.com/pricing](https://zillapi.com/pricing/). A lookup or search with no match costs 1 credit; other failed calls are free. Search uses more credits as it returns more listings, so keep **Max Results** tight.

## Usage

- Every operation returns the API's JSON response as one item: `{ "data": ..., "request_id": "..." }`. Search also returns `meta.count`.
- **Search needs a bounding box.** Set **Filters > Bounding Box** to `west,south,east,north` in decimal degrees, for example `-97.85,30.20,-97.65,30.35` for central Austin. You can read the bounds from a Zillow map URL or draw them with a tool such as [bboxfinder.com](https://bboxfinder.com/). **Location** is only a label: on its own it doesn't set the search area, and the node stops with an error before calling the API.
- To process one listing per item, add n8n's **Split Out** node after **Search** and split out the `data` field.
- Lookups and searches fetch live data, so a call can take several seconds.
- With **Settings > On Error > Continue**, a failed item returns `{ "error": "..." }` and the remaining items still run.

## Example workflows

**1. Value one property.** Add a Zillapi node, choose **Property > Get by Address** and enter a US street address with city and state. The Zestimate is in `data.zestimate`. To fetch only the valuation, use **Get by Zpid** or **Get Zestimate** with the `zpid` from an earlier result.

**2. Value the listings in an area.** Import [`examples/search-then-zestimate.json`](examples/search-then-zestimate.json) (in n8n: **Workflows > Import from File**), then select your Zillapi credential in both Zillapi nodes. It runs:

1. **Search** for-sale listings in a bounding box (Max Results 5).
2. **Split Out** the `data` field, giving one item per listing.
3. **Get Zestimate** for each listing, using `{{ $json.zpid }}`.

## Compatibility

Requires n8n 1.85.0 or later (from version 0.2.0 of this node). On older n8n, use version 0.1.2.

## Resources

- [Zillapi quickstart](https://zillapi.com/quickstart/)
- [API reference](https://zillapi.com/api/properties/)
- [OpenAPI spec](https://zillapi.com/openapi.json)
- Family: [MCP server](https://github.com/ZeroPointRepo/zillow-mcp) and [agent skills](https://github.com/ZeroPointRepo/zillow-skills)

## Related Zillapi projects

- [zillow-api](https://github.com/ZeroPointRepo/zillow-api): REST API docs and examples
- [zillow-mcp](https://github.com/ZeroPointRepo/zillow-mcp): MCP server for Claude, ChatGPT, Cursor and Claude Code
- [zillow-skills](https://github.com/ZeroPointRepo/zillow-skills): agent skills (one-command install)
- [zillow-plugin](https://github.com/ZeroPointRepo/zillow-plugin): plugin for Claude Code and Cursor
- [n8n-nodes-zillapi](https://github.com/ZeroPointRepo/n8n-nodes-zillapi): n8n community node
- [crewai-zillapi](https://github.com/zillapi/crewai-zillapi): CrewAI tools
- Examples: [zillapi-vercel-ai-sdk-example](https://github.com/ZeroPointRepo/zillapi-vercel-ai-sdk-example) (Vercel AI SDK), [zillapi-openai-agents-example](https://github.com/ZeroPointRepo/zillapi-openai-agents-example) (OpenAI Agents SDK)
- Demos: [property-fair-value](https://github.com/ZeroPointRepo/property-fair-value), [property-scanner](https://github.com/ZeroPointRepo/property-scanner)

Learn more: [Zillow API guide](https://zillapi.com/zillow-api/) · [For AI agents](https://zillapi.com/ai-agents/) · [Pricing](https://zillapi.com/pricing/) · [Zillow API alternatives](https://zillapi.com/alternatives/zillow-api/) · [Zillow's Claude connector vs Zillapi](https://zillapi.com/compare/zillow-claude-connector-vs-zillapi/) · [Zillow API pricing explained](https://zillapi.com/blog/zillow-api-pricing/) · [YouTube](https://www.youtube.com/@zillapi)

## Disclosure

Zillapi is an independent service and is not affiliated with, endorsed by, or sponsored by Zillow Group, Inc. "Zillow" and "Zestimate" are registered trademarks of Zillow Group, Inc.

## License

[MIT](LICENSE)
