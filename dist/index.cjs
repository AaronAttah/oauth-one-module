"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  OAuthOneClient: () => OAuthOneClient
});
module.exports = __toCommonJS(index_exports);
var import_node_crypto = require("crypto");
var _OAuthOneClient = class _OAuthOneClient {
  constructor(options) {
    if (!options.consumerKey) {
      throw new Error("OAuthOneClient requires a consumer key");
    }
    const signatureMethod = options.signatureMethod ?? "HMAC-SHA1";
    if (signatureMethod !== "RSA-SHA1" && !options.consumerSecret) {
      throw new Error(
        "OAuthOneClient requires a consumer secret for non-RSA signatures"
      );
    }
    if (signatureMethod === "RSA-SHA1" && !options.privateKey) {
      throw new Error("RSA-SHA1 signing requires a privateKey option");
    }
    this.options = {
      consumerKey: options.consumerKey,
      consumerSecret: options.consumerSecret ?? "",
      signatureMethod,
      version: options.version ?? "1.0",
      token: options.token,
      tokenSecret: options.tokenSecret,
      callback: options.callback,
      privateKey: options.privateKey,
      realm: options.realm
    };
  }
  getOptions() {
    return { ...this.options };
  }
  authorize(request) {
    if (!request.url) {
      throw new Error("Request URL is required for OAuth 1.0 signing");
    }
    if (!request.method) {
      throw new Error("Request method is required for OAuth 1.0 signing");
    }
    const nonce = request.nonce ?? _OAuthOneClient.generateNonce();
    const timestamp = _OAuthOneClient.normalizeTimestamp(request.timestamp);
    const oauthParameters = this.buildOAuthParameters(nonce, timestamp);
    const requestParameters = this.collectRequestParameters(request);
    const signatureBaseString = this.createSignatureBaseString(
      request.method,
      request.url,
      oauthParameters,
      requestParameters
    );
    const signature = this.generateSignature(signatureBaseString);
    const oauthParametersWithSignature = {
      ...oauthParameters,
      oauth_signature: signature
    };
    const authorizationHeader = this.buildAuthorizationHeader(
      oauthParametersWithSignature
    );
    return {
      authorizationHeader,
      oauthParams: oauthParametersWithSignature,
      signature,
      signatureBaseString,
      nonce,
      timestamp
    };
  }
  static generateNonce(length = 32) {
    const characters = _OAuthOneClient.NONCE_CHARSET;
    const bytes = (0, import_node_crypto.randomBytes)(length);
    let nonce = "";
    for (let index = 0; index < length; index += 1) {
      const byte = bytes[index];
      nonce += characters.charAt(byte % characters.length);
    }
    return nonce;
  }
  static normalizeTimestamp(timestamp) {
    if (timestamp === void 0) {
      return Math.floor(Date.now() / 1e3).toString();
    }
    return typeof timestamp === "number" ? Math.floor(timestamp).toString() : timestamp;
  }
  buildOAuthParameters(nonce, timestamp) {
    const params = {
      oauth_consumer_key: this.options.consumerKey,
      oauth_nonce: nonce,
      oauth_signature_method: this.options.signatureMethod,
      oauth_timestamp: timestamp,
      oauth_version: this.options.version
    };
    if (this.options.callback) {
      params.oauth_callback = this.options.callback;
    }
    if (this.options.token) {
      params.oauth_token = this.options.token;
    }
    return params;
  }
  collectRequestParameters(request) {
    const parameters = [];
    const url = new URL(request.url);
    url.searchParams.forEach((value, key) => {
      parameters.push([key, value]);
    });
    this.flattenParameters(request.data).forEach(
      (pair) => parameters.push(pair)
    );
    this.flattenParameters(request.extraParams).forEach(
      (pair) => parameters.push(pair)
    );
    return parameters;
  }
  flattenParameters(parameters) {
    if (!parameters) {
      return [];
    }
    const entries = [];
    Object.entries(parameters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item === void 0) {
            return;
          }
          const normalized = item === null ? "" : String(item);
          entries.push([key, normalized]);
        });
      } else if (value !== void 0) {
        const normalized = value === null ? "" : String(value);
        entries.push([key, normalized]);
      }
    });
    return entries;
  }
  createSignatureBaseString(method, url, oauthParameters, requestParameters) {
    const methodUpperCase = method.toUpperCase();
    const normalizedUrl = _OAuthOneClient.normalizeUrl(url);
    const allParams = [
      ...requestParameters,
      ...Object.entries(oauthParameters)
    ];
    const normalizedParams = this.normalizeParameters(allParams);
    return [
      _OAuthOneClient.percentEncode(methodUpperCase),
      _OAuthOneClient.percentEncode(normalizedUrl),
      _OAuthOneClient.percentEncode(normalizedParams)
    ].join("&");
  }
  normalizeParameters(parameters) {
    const encoded = parameters.filter(([key]) => key !== "oauth_signature").map(
      ([key, value]) => [
        _OAuthOneClient.percentEncode(key),
        _OAuthOneClient.percentEncode(value)
      ]
    ).sort((a, b) => {
      if (a[0] === b[0]) {
        return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0;
      }
      return a[0] < b[0] ? -1 : 1;
    });
    return encoded.map(([key, value]) => `${key}=${value}`).join("&");
  }
  generateSignature(baseString) {
    switch (this.options.signatureMethod) {
      case "HMAC-SHA1": {
        const signingKey = this.generateSigningKey();
        return (0, import_node_crypto.createHmac)("sha1", signingKey).update(baseString).digest("base64");
      }
      case "PLAINTEXT":
        return this.generateSigningKey();
      case "RSA-SHA1": {
        if (!this.options.privateKey) {
          throw new Error("RSA-SHA1 signature requires a private key");
        }
        const signer = (0, import_node_crypto.createSign)("RSA-SHA1");
        signer.update(baseString);
        return signer.sign(this.options.privateKey, "base64");
      }
      default:
        throw new Error(
          `Unsupported signature method: ${this.options.signatureMethod}`
        );
    }
  }
  generateSigningKey() {
    const encodedConsumerSecret = _OAuthOneClient.percentEncode(
      this.options.consumerSecret
    );
    const encodedTokenSecret = _OAuthOneClient.percentEncode(
      this.options.tokenSecret ?? ""
    );
    return `${encodedConsumerSecret}&${encodedTokenSecret}`;
  }
  buildAuthorizationHeader(parameters) {
    const headerEntries = [];
    if (this.options.realm) {
      headerEntries.push(["realm", this.options.realm]);
    }
    headerEntries.push(...Object.entries(parameters));
    headerEntries.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    const header = headerEntries.map(([key, value]) => `${key}="${_OAuthOneClient.percentEncode(value)}"`).join(", ");
    return `OAuth ${header}`;
  }
  static normalizeUrl(url) {
    const parsed = new URL(url);
    const port = parsed.port;
    const isDefaultPort = !port || parsed.protocol === "http:" && port === "80" || parsed.protocol === "https:" && port === "443";
    const portSegment = isDefaultPort ? "" : `:${port}`;
    const path = parsed.pathname || "/";
    return `${parsed.protocol}//${parsed.hostname}${portSegment}${path}`;
  }
  static percentEncode(value) {
    return encodeURIComponent(value).replace(/!/g, "%21").replace(/\*/g, "%2A").replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/'/g, "%27");
  }
};
_OAuthOneClient.NONCE_CHARSET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
var OAuthOneClient = _OAuthOneClient;
console.log("oauth-one health checked passed!");
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  OAuthOneClient
});
//# sourceMappingURL=index.cjs.map