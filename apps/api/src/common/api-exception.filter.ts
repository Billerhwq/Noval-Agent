import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

type ErrorBody = { code?: string; message?: string | string[]; details?: unknown };

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const request = context.getRequest<Request & { requestId?: string }>();
    const response = context.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = '服务暂时不可用，请稍后重试。';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else {
        const errorBody = body as ErrorBody;
        code = errorBody.code || this.defaultCode(status);
        message = Array.isArray(errorBody.message) ? errorBody.message.join('；') : errorBody.message || message;
        details = errorBody.details;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2002') {
      status = HttpStatus.CONFLICT;
      code = 'RESOURCE_CONFLICT';
      message = '该记录已经存在。';
    }

    response.status(status).json({
      error: {
        code,
        message,
        requestId: request.requestId,
        ...(details === undefined ? {} : { details }),
      },
    });
  }

  private defaultCode(status: number) {
    if (status === 400) return 'VALIDATION_ERROR';
    if (status === 401) return 'UNAUTHORIZED';
    if (status === 403) return 'FORBIDDEN';
    if (status === 404) return 'NOT_FOUND';
    if (status === 409) return 'RESOURCE_CONFLICT';
    if (status === 429) return 'RATE_LIMITED';
    return 'REQUEST_FAILED';
  }
}

