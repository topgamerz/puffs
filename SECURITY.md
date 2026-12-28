# Security policy

## Report a vulnerability

[Open a private security report](https://github.com/zamarrowski/botijo/security/advisories/new)
so the maintainer can review it before details are public. Please keep security
reports out of public issues and pull requests.

Include the affected version or commit, runtime and browser, a minimal example,
the behaviour you observed and its impact. Remove personal data, credentials and
live service URLs. If you would like credit for the report, include the name or
handle you would like us to use.

## Supported versions

Before the first release, fixes land on `main`. After release, only the latest
published version receives security fixes.

## Using botijo

- Treat custom JavaScript callbacks as application code. For user-selected
  looks, use the values in `CATALOG`.
- Use a public identifier in a URL. Names in request paths may be logged or
  cached by a hosting provider.
- The example Worker and the server handler generate SVGs on demand. Apply
  request limits and caching appropriate for your deployment.
- Request microphone input only with the user's knowledge and stop the
  meter and any audio tracks your app owns when finished.
