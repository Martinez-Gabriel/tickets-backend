import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    const isHttp = exception instanceof HttpException;
    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload = isHttp ? (exception as HttpException).getResponse() : null;

    const message =
      typeof payload === 'object' && payload && (payload as any).message
        ? Array.isArray((payload as any).message)
          ? (payload as any).message.join(', ')
          : (payload as any).message
        : isHttp
          ? (exception as any).message
          : 'Internal server error';

    res.status(status).json({
      status: 'fail',
      message,
      code: status,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
