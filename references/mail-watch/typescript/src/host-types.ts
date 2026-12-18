// The few shapes the handler is given by the host (a web request broker and a key-value state), written out here so the
// module needs nothing but TypeScript.
export type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string };
export interface Header { readonly name: string; readonly value: string }
export interface BrokerRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: readonly Header[];
  readonly body?: Uint8Array;
  readonly contentType?: string;
  readonly timeoutMs?: number;
  readonly maxResponseBytes?: number;
  readonly acceptedStatusMin?: number;
  readonly acceptedStatusMax?: number;
  readonly endpointHandle?: string;
  readonly secretHandle?: string;
  readonly authHeader?: string;
  readonly authScheme?: string;
}
export interface Broker {
  httpStart(request: BrokerRequest): Result<number>;
  httpStatus(handle: number): Result<number>;
  httpResponseHeaders(handle: number): Result<readonly Header[]>;
  httpRead(handle: number, maxBytes: number): Result<Uint8Array | undefined>;
  httpCancel(handle: number): void;
  httpDrop(handle: number): void;
}
export interface ScopedState {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  list(prefix: string): readonly string[];
  delete(key: string): boolean;
}
