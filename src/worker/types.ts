export interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  GUESTBOOK_DB?: D1Database;
  website_db?: D1Database;
  GUESTBOOK_RATE_LIMITER?: RateLimitBinding;
  ENABLE_LOCAL_IP_GEOLOCATION?: boolean;
  GRAVATAR_PROFILE_ID?: string;
}

export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean }>;
}

export interface CloudflareRequest extends Request {
  cf?: {
    city?: string;
    region?: string;
    country?: string;
  };
}
