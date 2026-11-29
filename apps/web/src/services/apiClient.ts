const TOKEN_STORAGE_KEY = 'ledgerx_access_token';
const ORG_STORAGE_KEY = 'ledgerx_active_org_id';

export class ApiError extends Error {
  readonly status: number;
  readonly details?: string[];

  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const memoryStorage = new Map<string, string>();

function getStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return {
    getItem: (key: string) => memoryStorage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryStorage.set(key, value);
    },
    removeItem: (key: string) => {
      memoryStorage.delete(key);
    },
  };
}

export function getStoredToken(): string | null {
  return getStorage().getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    getStorage().setItem(TOKEN_STORAGE_KEY, token);
  } else {
    getStorage().removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getStoredOrganisationId(): string | null {
  return getStorage().getItem(ORG_STORAGE_KEY);
}

export function setStoredOrganisationId(orgId: string | null): void {
  if (orgId) {
    getStorage().setItem(ORG_STORAGE_KEY, orgId);
  } else {
    getStorage().removeItem(ORG_STORAGE_KEY);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { organisationId?: string | null } = {},
): Promise<T> {
  const { organisationId, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  headers.set('Content-Type', 'application/json');

  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (organisationId) {
    headers.set('x-organisation-id', organisationId);
  }

  const response = await fetch(`/api${path}`, {
    ...rest,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let details: string[] | undefined;
    try {
      const body = (await response.json()) as {
        message?: string | string[];
        errors?: string[];
      };
      if (Array.isArray(body.errors)) {
        details = body.errors;
      }
      if (typeof body.message === 'string') {
        message = body.message;
      } else if (Array.isArray(body.message) && body.message.length > 0) {
        message = body.message[0] ?? message;
        details = body.message;
      }
    } catch {
      // keep fallback HTTP error message
    }
    throw new ApiError(message, response.status, details);
  }

  return (await response.json()) as T;
}
