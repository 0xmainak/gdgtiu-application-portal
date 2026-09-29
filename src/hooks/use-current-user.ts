'use client';

import { useEffect, useState } from 'react';

export type CurrentUser = {
  id: string;
  email: string;
  role: string;
  name?: string;
  passoutYear?: number;
};

// One shared request per page load, so the header and page don't both hit /api/auth/me
let pending: Promise<CurrentUser | null> | null = null;

function fetchCurrentUser() {
  if (!pending) {
    pending = fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => (data?.authenticated ? (data.user as CurrentUser) : null))
      .catch(() => null);
  }
  return pending;
}

export function clearCurrentUser() {
  pending = null;
}

/** `undefined` while loading, `null` when signed out. */
export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetchCurrentUser().then((u) => {
      if (active) setUser(u);
    });
    return () => {
      active = false;
    };
  }, []);

  return user;
}
