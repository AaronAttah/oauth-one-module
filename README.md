# OAuth One Module

A production-ready OAuth 1.0 client for Node.js and TypeScript applications. This library provides deterministic request signing, canonical parameter handling, and support for HMAC-SHA1, RSA-SHA1, and PLAINTEXT signature methods.

## Table of Contents

1. [Features](#features)
2. [Installation](#installation)
3. [Quick Start](#quick-start)
4. [Usage Guide](#usage-guide)
5. [API Reference](#api-reference)
6. [Testing](#testing)
7. [Build](#build)
8. [Contributing](#contributing)
9. [License](#license)

## Features

- **Spec-compliant**: Normalizes OAuth parameters, encodes per RFC 5849, and generates signature base strings correctly.
- **Multiple signature methods**: Supports `HMAC-SHA1`, `PLAINTEXT`, and `RSA-SHA1` out of the box.
- **Deterministic scenarios**: Override nonce and timestamp for reproducible test cases.
- **Typed API**: Written in TypeScript with emitted declarations for downstream projects.
- **Comprehensive tests**: Jest suite covering helper utilities, signature generation, and edge cases.

## Installation

```bash
npm install oauth-one-module
```

Ensure Node.js 18 or later for native ESM and `node:` crypto APIs.

## Quick Start

```typescript
import { OAuthOneClient } from "oauth-one-module";

const client = new OAuthOneClient({
  consumerKey: process.env.OAUTH_CONSUMER_KEY!,
  consumerSecret: process.env.OAUTH_CONSUMER_SECRET!,
  token: process.env.OAUTH_TOKEN,
  tokenSecret: process.env.OAUTH_TOKEN_SECRET,
  callback: "https://example.com/oauth/callback",
  signatureMethod: "HMAC-SHA1",
});

const authorization = client.authorize({
  method: "POST",
  url: "https://api.example.com/resource",
  data: { status: "Hello Ladies + Gentlemen" },
});

await fetch("https://api.example.com/resource", {
  method: "POST",
  headers: {
    Authorization: authorization.authorizationHeader,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ status: "Hello Ladies + Gentlemen" }),
});
```

## Usage Guide

### Configuration Options

Create the client with a configuration object:

- **consumerKey** (`string`, required): OAuth consumer key issued by the provider.
- **consumerSecret** (`string`, optional for RSA): Shared secret used for `HMAC-SHA1` and `PLAINTEXT`.
- **token** (`string`, optional): Access token or request token.
- **tokenSecret** (`string`, optional): Token secret for `HMAC-SHA1` and `PLAINTEXT`.
- **signatureMethod** (`"HMAC-SHA1" | "PLAINTEXT" | "RSA-SHA1"`, default `"HMAC-SHA1"`).
- **callback** (`string`, optional): Callback URL used during the request-token step.
- **verifier** (`string`, optional): OAuth verifier when exchanging request tokens.
- **realm** (`string`, optional): Adds the realm attribute to the Authorization header.
- **privateKey** (`string`, required for RSA-SHA1): PEM-formatted RSA private key in PKCS#1 or PKCS#8 format.
- **nonceLength** (`number`, optional): Overrides the default nonce length (32).
- **clockSkew** (`number`, optional): Adjusts timestamp generation in seconds.

### Authorization Flow

1. **Instantiate the client** with your consumer credentials and optional defaults.
2. **Call `authorize`** for each request, supplying method, URL, and any request body or query params.
3. **Attach the Authorization header** returned by the client to your outbound HTTP request.

### Deterministic Signatures

Override `nonce` and `timestamp` within `authorize` for reproducible signatures (useful in tests or debugging).

```typescript
const { authorizationHeader } = client.authorize({
  method: "GET",
  url: "https://photos.example.net/photos",
  nonce: "kllo9940pd9333jh",
  timestamp: "1191242096",
});
```

### RSA-SHA1 Signing

```typescript
import fs from "node:fs";

const rsaClient = new OAuthOneClient({
  consumerKey: process.env.OAUTH_CONSUMER_KEY!,
  signatureMethod: "RSA-SHA1",
  privateKey: fs.readFileSync("./rsa-private.pem", "utf8"),
});

const { authorizationHeader } = rsaClient.authorize({
  method: "GET",
  url: "https://api.example.com/resource",
});
```

### PLAINTEXT Signing

```typescript
const plaintextClient = new OAuthOneClient({
  consumerKey: "key",
  consumerSecret: "secret",
  token: "access-token",
  tokenSecret: "access-secret",
  signatureMethod: "PLAINTEXT",
});

const { authorizationHeader } = plaintextClient.authorize({
  method: "POST",
  url: "https://api.example.com/resource",
});
```

## API Reference

### `class OAuthOneClient`

#### Constructor

```typescript
new OAuthOneClient(config: OAuthOneClientConfig)
```

Initializes the client. Throws an error if required fields for the selected signature method are missing.

#### `authorize(request: OAuthRequestOptions): AuthorizationResult`

- **method** (`string`, required): HTTP method.
- **url** (`string`, required): Request URL including query string.
- **data** (`Record<string, unknown> | URLSearchParams | string | undefined`): Body parameters to be merged into the signature base string.
- **extraParams** (`Record<string, unknown> | undefined`): Additional OAuth parameters to include (e.g., `oauth_callback` or provider-specific fields).
- **nonce** (`string`, optional): Manually supply a nonce.
- **timestamp** (`string | number`, optional): Manually supply seconds-since-epoch timestamp.

**Returns:**

- **authorizationHeader** (`string`): Fully formatted `Authorization` header.
- **signature** (`string`): Generated OAuth signature.
- **signatureBaseString** (`string`): Canonical base string useful for debugging.
- **oauthParams** (`Record<string, string>`): Final set of OAuth parameters including `oauth_signature`.
- **nonce** (`string`): The nonce used.
- **timestamp** (`string`): The timestamp used.

### Utility Behavior

- Properly percent-encodes keys and values per OAuth rules.
- Normalizes request parameters, including nested arrays and objects via deterministic flattening.
- Canonicalizes URLs by lowercasing scheme/host, omitting default ports, and sorting query parameters.
- Supports deterministic nonce/timestamp generation with the ability to override.

## Testing

Run the Jest suite to verify behaviour:

```bash
npm test
```

All tests exercise HMAC, RSA, and PLAINTEXT signing plus deterministic scenarios.

## Build

Produce the bundled ESM, CJS, and d.ts outputs using tsup:

```bash
npm run build
```

Artifacts land in the `dist/` directory.

## Contributing

1. Fork the repository and create a feature branch.
2. Ensure lint, test, and typecheck commands pass.
3. Submit a pull request with a concise description of changes.

## License

ISC License © Attah Ojima Aaron
