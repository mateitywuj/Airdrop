/**
 * Native browser fetch shim replacing `cross-fetch/dist/browser-ponyfill.js`.
 *
 * `cross-fetch@3.2.0`'s browser ponyfill executes `this.fetch = false` and
 * `this.DOMException = __global__.DOMException` on an object whose prototype is
 * `globalThis`, throwing `TypeError: Attempted to assign to readonly property.`
 * in Safari/iOS WebKit strict mode when bundled by Vite/Rolldown.
 *
 * All supported browsers ship native `fetch`, `Headers`, `Request`, and `Response`.
 */
const nativeFetch: typeof fetch = (...args) => globalThis.fetch(...args);

export const fetchImpl = nativeFetch;
export const HeadersImpl = globalThis.Headers;
export const RequestImpl = globalThis.Request;
export const ResponseImpl = globalThis.Response;

export {
  nativeFetch as fetch,
  HeadersImpl as Headers,
  RequestImpl as Request,
  ResponseImpl as Response,
};

export default nativeFetch;
