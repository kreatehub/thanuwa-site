// Imported first by main.tsx: converts old stored values before any persisted signal reads them.
import { migrateStorage } from './migrate';
migrateStorage();
