/**
 * Version des JSON-Formats, das xiri-ng rendert. xiri-go führt dieselbe Zahl als `protocol.Version` und meldet sie
 * über den Header `X-Xiri-Protocol` (Middleware `protocol.Middleware()`). Steigt nur bei einem Breaking Change am JSON.
 */
export const XIRI_PROTOCOL_VERSION = 1;
