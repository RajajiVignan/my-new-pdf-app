import { NextRequest, NextResponse } from 'next/server';
import { ResponseHandler } from '@/lib/response';
import { AppError } from '@/lib/errors';

export async function errorHandler(
  request: NextRequest,
  error: Error | AppError,
  context?: { route?: string }
) {
  // Log the error (using your logging system)
  console.error(`API Error [${context?.route}]:`, {
    error: error.message,
    stack: error.stack,
    url: request.url,
    method: request.method,
  });

  // Handle known errors
  if (error instanceof AppError) {
    return ResponseHandler.error(error);
  }

  // Database connection errors
  if (error.message.includes('Connection')) {
    return ResponseHandler.error(
      new AppError(503, 'Database connection error', 'SYSTEM_DATABASE_ERROR')
    );
  }

  // Handle validation errors (e.g., from Zod)
  if (error.name === 'ZodError') {
    return ResponseHandler.badRequest('Validation failed', error);
  }

  // Handle JWT/Auth errors
  if (error.message.includes('jwt')) {
    return ResponseHandler.unauthorized('Invalid or expired token');
  }

  // Default error response
  return ResponseHandler.error(
    new AppError(500, 'An unexpected error occurred', 'SYSTEM_UNEXPECTED_ERROR')
  );
}
