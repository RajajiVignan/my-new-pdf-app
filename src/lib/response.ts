import { NextResponse } from 'next/server';
import { AppError, ErrorCodes } from './errors';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: string;
    requestId: string;
    processingTime?: number;
  };
}

export class ResponseHandler {
  private static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  static success<T>(data: T, metadata?: Partial<ApiResponse<T>['metadata']>): NextResponse {
    const response: ApiResponse<T> = {
      success: true,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: this.generateRequestId(),
        ...metadata,
      },
    };

    return NextResponse.json(response, { status: 200 });
  }

  static error(error: Error | AppError): NextResponse {
    const isAppError = error instanceof AppError;
    const statusCode = isAppError ? error.statusCode : 500;
    
    const response: ApiResponse<null> = {
      success: false,
      error: {
        code: isAppError ? error.errorCode : ErrorCodes.SYSTEM_UNEXPECTED_ERROR,
        message: error.message,
        details: isAppError ? error.details : undefined,
      },
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: this.generateRequestId(),
      },
    };

    return NextResponse.json(response, { status: statusCode });
  }

  static created<T>(data: T): NextResponse {
    return NextResponse.json({
      success: true,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        requestId: this.generateRequestId(),
      },
    }, { status: 201 });
  }

  static noContent(): NextResponse {
    return new NextResponse(null, { status: 204 });
  }

  static badRequest(message: string, details?: any): NextResponse {
    return this.error(new AppError(400, message, ErrorCodes.VALIDATION_FAILED, details));
  }

  static unauthorized(message: string = 'Unauthorized'): NextResponse {
    return this.error(new AppError(401, message, ErrorCodes.AUTH_INVALID_CREDENTIALS));
  }

  static forbidden(message: string = 'Forbidden'): NextResponse {
    return this.error(new AppError(403, message, ErrorCodes.AUTH_INSUFFICIENT_PERMISSIONS));
  }

  static notFound(message: string = 'Not Found'): NextResponse {
    return this.error(new AppError(404, message, ErrorCodes.FILE_NOT_FOUND));
  }

  static tooManyRequests(message: string = 'Too Many Requests'): NextResponse {
    return this.error(new AppError(429, message, ErrorCodes.RATE_LIMIT_EXCEEDED));
  }
}
