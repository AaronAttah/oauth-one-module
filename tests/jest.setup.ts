import { TextEncoder, TextDecoder } from "node:util";

if (typeof global.TextEncoder === "undefined") {
  // @ts-expect-error NodeJS typings missing DOM lib
  global.TextEncoder = TextEncoder;
}

if (typeof global.TextDecoder === "undefined") {
  // @ts-expect-error NodeJS typings missing DOM lib
  global.TextDecoder = TextDecoder;
}


// import { TextEncoder, TextDecoder } from "node:util";

// type GlobalWithTextEncoding = typeof globalThis & {
//   TextEncoder?: typeof TextEncoder;
//   TextDecoder?: typeof TextDecoder;
// };

// const globalWithTextEncoding = globalThis as GlobalWithTextEncoding;

// if (typeof globalWithTextEncoding.TextEncoder === "undefined") {
//   globalWithTextEncoding.TextEncoder = TextEncoder;
// }

// if (typeof globalWithTextEncoding.TextDecoder === "undefined") {
//   globalWithTextEncoding.TextDecoder = TextDecoder;
// }
