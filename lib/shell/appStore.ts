"use client";

import { useSyncExternalStore } from "react";
import type { OperationalBranch } from "@/types/schema";

export type DevRole = "CASHIER" | "OWNER";

const BRANCH_STORAGE_KEY = "sk.branch";
const ROLE_STORAGE_KEY = "sk.role";

const DEFAULT_BRANCH: OperationalBranch = "SHOP_69";
const DEFAULT_ROLE: DevRole = "CASHIER";

let cachedBranch: OperationalBranch | null = null;
let cachedRole: DevRole | null = null;

const listeners = new Set<() => void>();
let storageListenerAttached = false;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function readBranchFromStorage(): OperationalBranch {
  if (typeof window === "undefined") {
    return DEFAULT_BRANCH;
  }
  try {
    const raw = window.localStorage.getItem(BRANCH_STORAGE_KEY);
    if (raw === "SHOP_69" || raw === "SHOP_118") {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return DEFAULT_BRANCH;
}

function readRoleFromStorage(): DevRole {
  if (typeof window === "undefined") {
    return DEFAULT_ROLE;
  }
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (raw === "CASHIER" || raw === "OWNER") {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return DEFAULT_ROLE;
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key === BRANCH_STORAGE_KEY || event.key === null) {
    cachedBranch = readBranchFromStorage();
  }
  if (event.key === ROLE_STORAGE_KEY || event.key === null) {
    cachedRole = readRoleFromStorage();
  }
  emitChange();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      typeof window !== "undefined" &&
      storageListenerAttached
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      storageListenerAttached = false;
    }
  };
}

function getBranchSnapshot(): OperationalBranch {
  if (cachedBranch === null) {
    cachedBranch = readBranchFromStorage();
  }
  return cachedBranch;
}

function getRoleSnapshot(): DevRole {
  if (cachedRole === null) {
    cachedRole = readRoleFromStorage();
  }
  return cachedRole;
}

export function setBranch(branch: OperationalBranch): void {
  cachedBranch = branch;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(BRANCH_STORAGE_KEY, branch);
    } catch {
      // Ignore storage write failures.
    }
  }
  emitChange();
}

export function setRole(role: DevRole): void {
  cachedRole = role;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore storage write failures.
    }
  }
  emitChange();
}

export function useActiveBranch(): OperationalBranch {
  return useSyncExternalStore(
    subscribe,
    getBranchSnapshot,
    () => DEFAULT_BRANCH,
  );
}

export function useRole(): DevRole {
  return useSyncExternalStore(subscribe, getRoleSnapshot, () => DEFAULT_ROLE);
}
