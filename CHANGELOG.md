# Changelog

## 0.1.3

- Listing search: Bounding Box is required. A search without one now stops with a clear error before calling the API. Location is shown as a label only.
- Help text: removed prices and credit counts (see https://zillapi.com/pricing/) and the field count.
- Errors: API failures surface as n8n API errors with the HTTP status and the API's message.
- Credential: added the ZillAPI icon. The node icon has light and dark variants.
- Project: moved to the n8n node starter layout (`@n8n/node-cli` lint and build), added tests and an example workflow, and publishes from GitHub Actions with npm provenance.
- Requires n8n 1.85.0 or later.
