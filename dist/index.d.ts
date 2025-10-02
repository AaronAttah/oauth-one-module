type OAuthOneSignatureMethod = "HMAC-SHA1" | "PLAINTEXT" | "RSA-SHA1";
type OAuthOnePrimitive = string | number | boolean | null | undefined;
type OAuthOneParameterValue = OAuthOnePrimitive | Array<string | number | boolean | null | undefined>;
type OAuthOneParameters = Record<string, OAuthOneParameterValue>;
interface OAuthOneOptions {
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
interface OAuthOneAuthorizeRequest {
    url: string;
    method: string;
    data?: OAuthOneParameters;
    extraParams?: OAuthOneParameters;
    nonce?: string;
    timestamp?: string | number;
}
interface OAuthOneAuthorization {
    authorizationHeader: string;
    oauthParams: Record<string, string>;
    signature: string;
    signatureBaseString: string;
    nonce: string;
    timestamp: string;
}
declare class OAuthOneClient {
    private static readonly NONCE_CHARSET;
    private readonly options;
    constructor(options: OAuthOneOptions);
    getOptions(): OAuthOneOptions;
    authorize(request: OAuthOneAuthorizeRequest): OAuthOneAuthorization;
    static generateNonce(length?: number): string;
    private static normalizeTimestamp;
    private buildOAuthParameters;
    private collectRequestParameters;
    private flattenParameters;
    private createSignatureBaseString;
    private normalizeParameters;
    private generateSignature;
    private generateSigningKey;
    private buildAuthorizationHeader;
    private static normalizeUrl;
    private static percentEncode;
}

export { type OAuthOneAuthorization, type OAuthOneAuthorizeRequest, OAuthOneClient, type OAuthOneOptions, type OAuthOneParameterValue, type OAuthOneParameters, type OAuthOnePrimitive, type OAuthOneSignatureMethod };
