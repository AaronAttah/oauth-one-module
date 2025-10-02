import { generateKeyPairSync } from "node:crypto";
import {
  OAuthOneClient,
  type OAuthOneAuthorizeRequest,
  type OAuthOneAuthorization,
  type OAuthOneOptions,
} from "../src/index";

const rsaPrivateKey = generateKeyPairSync("rsa", {
  modulusLength: 1024,
})
  .privateKey.export({ type: "pkcs1", format: "pem" })
  .toString();

describe("OAuthOneClient", () => {
  const baseOptions: OAuthOneOptions = {
    consumerKey: "key",
    consumerSecret: "secret",
  };

  it("stores options with defaults", () => {
    const client = new OAuthOneClient(baseOptions);

    expect(client.getOptions()).toEqual({
      consumerKey: "key",
      consumerSecret: "secret",
      signatureMethod: "HMAC-SHA1",
      version: "1.0",
    });
  });

  it("generates an authorization header for a simple request", () => {
    const client = new OAuthOneClient(baseOptions);

    const auth = client.authorize({
      method: "POST",
      url: "https://api.example.com/resource",
      data: {
        status: "Hello Ladies + Gentlemen, a signed OAuth request!",
      },
    });

    expect(auth.authorizationHeader.startsWith("OAuth ")).toBe(true);
    expect(auth.signature).toBeTruthy();
    expect(auth.oauthParams.oauth_consumer_key).toBe("key");
    expect(auth.oauthParams.oauth_signature_method).toBe("HMAC-SHA1");
  });

  it("allows overriding nonce and timestamp for deterministic testing", () => {
    const client = new OAuthOneClient(baseOptions);

    const auth = client.authorize({
      method: "POST",
      url: "https://photos.example.net/photos",
      data: {
        file: "vacation.jpg",
        size: "original",
      },
      nonce: "kllo9940pd9333jh",
      timestamp: "1191242096",
      extraParams: {
        description: "a photo",
      },
    });

    expect(auth.nonce).toBe("kllo9940pd9333jh");
    expect(auth.timestamp).toBe("1191242096");
    expect(auth.signatureBaseString).toBe(
      "POST&https%3A%2F%2Fphotos.example.net%2Fphotos&description%3Da%2520photo%26file%3Dvacation.jpg%26oauth_consumer_key%3Dkey%26oauth_nonce%3Dkllo9940pd9333jh%26oauth_signature_method%3DHMAC-SHA1%26oauth_timestamp%3D1191242096%26oauth_version%3D1.0%26size%3Doriginal"
    );
  });

  it("supports PLAINTEXT signatures", () => {
    const client = new OAuthOneClient({
      ...baseOptions,
      signatureMethod: "PLAINTEXT",
    });

    const auth = client.authorize({
      method: "GET",
      url: "https://api.example.com/resource",
    });

    expect(auth.signature).toBe("secret&");
  });

  it("throws when consumer secret is missing for HMAC-SHA1", () => {
    expect(
      () =>
        new OAuthOneClient({
          consumerKey: "key",
        })
    ).toThrow(
      "OAuthOneClient requires a consumer secret for non-RSA signatures"
    );
  });

  it("throws when private key is missing for RSA-SHA1", () => {
    expect(
      () =>
        new OAuthOneClient({
          consumerKey: "key",
          consumerSecret: "",
          signatureMethod: "RSA-SHA1",
        })
    ).toThrow("RSA-SHA1 signing requires a privateKey option");
  });

  it("supports RSA-SHA1 signatures", () => {
    const client = new OAuthOneClient({
      ...baseOptions,
      signatureMethod: "RSA-SHA1",
      privateKey: rsaPrivateKey,
      consumerSecret: "", // Not used for RSA but kept for completeness
    });

    const auth = client.authorize({
      method: "POST",
      url: "https://api.example.com/resource",
    });

    expect(auth.signature).toBeTruthy();
  });

  it("includes realm when provided", () => {
    const client = new OAuthOneClient({
      ...baseOptions,
      realm: "Example",
    });

    const auth = client.authorize({
      method: "GET",
      url: "https://api.example.com/resource",
    });

    expect(auth.authorizationHeader).toContain('realm="Example"');
  });

  it("flattens array parameters", () => {
    const client = new OAuthOneClient(baseOptions);

    const auth = client.authorize({
      method: "GET",
      url: "https://api.example.com/resource?existing=1",
      extraParams: {
        multi: ["one", "two"],
      },
    });

    expect(auth.signatureBaseString).toContain(
      "existing%3D1%26multi%3Done%26multi%3Dtwo"
    );
  });
});
