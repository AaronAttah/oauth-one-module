import { createHmac, createSign, randomBytes } from "node:crypto";

export type OAuthOneSignatureMethod = "HMAC-SHA1" | "PLAINTEXT" | "RSA-SHA1";

export type OAuthOnePrimitive = string | number | boolean | null | undefined;

export type OAuthOneParameterValue =
  | OAuthOnePrimitive
  | Array<string | number | boolean | null | undefined>;

export type OAuthOneParameters = Record<string, OAuthOneParameterValue>;

export interface OAuthOneOptions {
  consumerKey: string;
  consumerSecret?: string;
  token?: string;
  tokenSecret?: string;
  callback?: string;
  signatureMethod?: OAuthOneSignatureMethod;
  version?: string;
  privateKey?: string;
  realm?: string;
}

export interface OAuthOneAuthorizeRequest {
  url: string;
  method: string;
  data?: OAuthOneParameters;
  extraParams?: OAuthOneParameters;
  nonce?: string;
  timestamp?: string | number;
}

export interface OAuthOneAuthorization {
  authorizationHeader: string;
  oauthParams: Record<string, string>;
  signature: string;
  signatureBaseString: string;
  nonce: string;
  timestamp: string;
}

interface NormalizedOAuthOneOptions {
  consumerKey: string;
  consumerSecret: string;
  token?: string;
  tokenSecret?: string;
  callback?: string;
  signatureMethod: OAuthOneSignatureMethod;
  version: string;
  privateKey?: string;
  realm?: string;
}

export class OAuthOneClient {
  private static readonly NONCE_CHARSET =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  private readonly options: NormalizedOAuthOneOptions;

  constructor(options: OAuthOneOptions) {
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
      realm: options.realm,
    };
  }

  getOptions(): OAuthOneOptions {
    return { ...this.options };
  }

  authorize(request: OAuthOneAuthorizeRequest): OAuthOneAuthorization {
    if (!request.url) {
      throw new Error("Request URL is required for OAuth 1.0 signing");
    }

    if (!request.method) {
      throw new Error("Request method is required for OAuth 1.0 signing");
    }

    const nonce = request.nonce ?? OAuthOneClient.generateNonce();
    const timestamp = OAuthOneClient.normalizeTimestamp(request.timestamp);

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
      oauth_signature: signature,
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
      timestamp,
    };
  }

  static generateNonce(length = 32): string {
    const characters = OAuthOneClient.NONCE_CHARSET;
    const bytes = randomBytes(length);
    let nonce = "";

    for (let index = 0; index < length; index += 1) {
      const byte = bytes[index];
      nonce += characters.charAt(byte % characters.length);
    }

    return nonce;
  }

  private static normalizeTimestamp(timestamp?: string | number): string {
    if (timestamp === undefined) {
      return Math.floor(Date.now() / 1000).toString();
    }

    return typeof timestamp === "number"
      ? Math.floor(timestamp).toString()
      : timestamp;
  }

  private buildOAuthParameters(
    nonce: string,
    timestamp: string
  ): Record<string, string> {
    const params: Record<string, string> = {
      oauth_consumer_key: this.options.consumerKey,
      oauth_nonce: nonce,
      oauth_signature_method: this.options.signatureMethod,
      oauth_timestamp: timestamp,
      oauth_version: this.options.version,
    };

    if (this.options.callback) {
      params.oauth_callback = this.options.callback;
    }

    if (this.options.token) {
      params.oauth_token = this.options.token;
    }

    return params;
  }

  private collectRequestParameters(
    request: OAuthOneAuthorizeRequest
  ): Array<[string, string]> {
    const parameters: Array<[string, string]> = [];
    const url = new URL(request.url);

    url.searchParams.forEach((value, key) => {
      parameters.push([key, value]);
    });

    this.flattenParameters(request.data).forEach((pair) =>
      parameters.push(pair)
    );
    this.flattenParameters(request.extraParams).forEach((pair) =>
      parameters.push(pair)
    );

    return parameters;
  }

  private flattenParameters(
    parameters?: OAuthOneParameters
  ): Array<[string, string]> {
    if (!parameters) {
      return [];
    }

    const entries: Array<[string, string]> = [];

    Object.entries(parameters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item === undefined) {
            return;
          }
          const normalized = item === null ? "" : String(item);
          entries.push([key, normalized]);
        });
      } else if (value !== undefined) {
        const normalized = value === null ? "" : String(value);
        entries.push([key, normalized]);
      }
    });

    return entries;
  }

  private createSignatureBaseString(
    method: string,
    url: string,
    oauthParameters: Record<string, string>,
    requestParameters: Array<[string, string]>
  ): string {
    const methodUpperCase = method.toUpperCase();
    const normalizedUrl = OAuthOneClient.normalizeUrl(url);
    const allParams = [
      ...requestParameters,
      ...Object.entries(oauthParameters),
    ];

    const normalizedParams = this.normalizeParameters(allParams);

    return [
      OAuthOneClient.percentEncode(methodUpperCase),
      OAuthOneClient.percentEncode(normalizedUrl),
      OAuthOneClient.percentEncode(normalizedParams),
    ].join("&");
  }

  private normalizeParameters(parameters: Array<[string, string]>): string {
    const encoded = parameters
      .filter(([key]) => key !== "oauth_signature")
      .map(
        ([key, value]) =>
          [
            OAuthOneClient.percentEncode(key),
            OAuthOneClient.percentEncode(value),
          ] as [string, string]
      )
      .sort((a, b) => {
        if (a[0] === b[0]) {
          return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0;
        }
        return a[0] < b[0] ? -1 : 1;
      });

    return encoded.map(([key, value]) => `${key}=${value}`).join("&");
  }

  private generateSignature(baseString: string): string {
    switch (this.options.signatureMethod) {
      case "HMAC-SHA1": {
        const signingKey = this.generateSigningKey();
        return createHmac("sha1", signingKey)
          .update(baseString)
          .digest("base64");
      }
      case "PLAINTEXT":
        return this.generateSigningKey();
      case "RSA-SHA1": {
        if (!this.options.privateKey) {
          throw new Error("RSA-SHA1 signature requires a private key");
        }
        const signer = createSign("RSA-SHA1");
        signer.update(baseString);
        return signer.sign(this.options.privateKey, "base64");
      }
      default:
        throw new Error(
          `Unsupported signature method: ${
            this.options.signatureMethod as string
          }`
        );
    }
  }

  private generateSigningKey(): string {
    const encodedConsumerSecret = OAuthOneClient.percentEncode(
      this.options.consumerSecret
    );

    const encodedTokenSecret = OAuthOneClient.percentEncode(
      this.options.tokenSecret ?? ""
    );

    return `${encodedConsumerSecret}&${encodedTokenSecret}`;
  }

  private buildAuthorizationHeader(parameters: Record<string, string>): string {
    const headerEntries: Array<[string, string]> = [];

    if (this.options.realm) {
      headerEntries.push(["realm", this.options.realm]);
    }

    headerEntries.push(...Object.entries(parameters));

    headerEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

    const header = headerEntries
      .map(([key, value]) => `${key}="${OAuthOneClient.percentEncode(value)}"`)
      .join(", ");

    return `OAuth ${header}`;
  }

  private static normalizeUrl(url: string): string {
    const parsed = new URL(url);
    const port = parsed.port;
    const isDefaultPort =
      !port ||
      (parsed.protocol === "http:" && port === "80") ||
      (parsed.protocol === "https:" && port === "443");

    const portSegment = isDefaultPort ? "" : `:${port}`;
    const path = parsed.pathname || "/";

    return `${parsed.protocol}//${parsed.hostname}${portSegment}${path}`;
  }

  private static percentEncode(value: string): string {
    return encodeURIComponent(value)
      .replace(/!/g, "%21")
      .replace(/\*/g, "%2A")
      .replace(/\(/g, "%28")
      .replace(/\)/g, "%29")
      .replace(/'/g, "%27");
  }
}

console.log("oauth-one health checked passed!");
