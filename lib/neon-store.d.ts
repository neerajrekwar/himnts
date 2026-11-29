import type { AdminDatabaseSchema } from "@/lib/admin-types";

export function getNeonDatabaseUrl(): string;
export function isNeonConfigured(): boolean;
export function ensureNeonSchema(): Promise<void>;
export function readNeonStore(): Promise<Partial<AdminDatabaseSchema> | null>;
export function writeNeonStore(db: AdminDatabaseSchema): Promise<void>;
