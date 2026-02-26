import { fetch, Request, Response, Headers } from 'undici';
import { TextEncoder, TextDecoder } from 'util';

if (!globalThis.fetch) globalThis.fetch = fetch as any;
if (!globalThis.Request) globalThis.Request = Request as any;
if (!globalThis.Response) globalThis.Response = Response as any;
if (!globalThis.Headers) globalThis.Headers = Headers as any;
if (!globalThis.TextEncoder) globalThis.TextEncoder = TextEncoder as any;
if (!globalThis.TextDecoder) globalThis.TextDecoder = TextDecoder as any; 