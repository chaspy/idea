export { PrismaClient, Prisma } from '@prisma/client';
export type {
  PatentApplication,
  Publication,
  Party,
  ApplicationParty,
  IPC,
  ApplicationIPC,
  FI,
  ApplicationFI,
  FTerm,
  ApplicationFTerm,
  Citation,
  LegalEvent,
  TrialCase
} from '@prisma/client';

import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // In development, use a global variable to preserve the client across module reloads
  if (!(global as any).prisma) {
    (global as any).prisma = new PrismaClient({
      log: ['query', 'error', 'warn'],
    });
  }
  prisma = (global as any).prisma;
}

export default prisma;