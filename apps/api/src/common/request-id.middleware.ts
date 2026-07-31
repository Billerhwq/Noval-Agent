import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { v7 as uuidv7 } from 'uuid';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(request: Request & { requestId?: string }, response: Response, next: NextFunction) {
    const incoming = request.header('x-request-id');
    request.requestId = incoming && incoming.length <= 80 ? incoming : uuidv7();
    response.setHeader('x-request-id', request.requestId);
    next();
  }
}

