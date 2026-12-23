# Changelog

## 0.2.0

Breaking: requires n8n 1.85.0 or later. Earlier versions of n8n can't load this release.

- Listing search: Bounding Box is required. A search without one now stops with a clear error before calling the API. Location is shown as a label only.
- Help text: removed prices and credit counts (see https://zillapi.com/pricing/) and the field count.
- Errors: API failures surface as n8n API errors with the HTTP status and the API's message.
- Credential: added the ZillAPI icon. The node icon has light and dark variants.
- Project: moved to the n8n node starter layout (`@n8n/node-cli` lint and build), added tests and an example workflow, and publishes from GitHub Actions with npm provenance.
- Account: Get Profile returns the credit balance; Get Usage returns recent usage records (descriptions corrected).
