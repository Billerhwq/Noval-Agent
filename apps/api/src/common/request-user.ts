import type { Request } from 'express';

export type RequestUser = {
  id: string;
  email: string;
  displayName: string;
};

export type AuthenticatedRequest = Request & { user: RequestUser; requestId?: string };

