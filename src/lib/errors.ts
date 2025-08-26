export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public errorCode: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const ErrorCodes = {
  // Authentication Errors
  AUTH_INVALID_CREDENTIALS: 'AUTH_001',
  AUTH_SESSION_EXPIRED: 'AUTH_002',
  AUTH_INSUFFICIENT_PERMISSIONS: 'AUTH_003',
  
  // File Operations
  FILE_UPLOAD_FAILED: 'FILE_001',
  FILE_TOO_LARGE: 'FILE_002',
  FILE_INVALID_TYPE: 'FILE_003',
  FILE_PROCESSING_FAILED: 'FILE_004',
  FILE_NOT_FOUND: 'FILE_005',
  
  // Rate Limiting
  RATE_LIMIT_EXCEEDED: 'RATE_001',
  
  // System Errors
  SYSTEM_DATABASE_ERROR: 'SYS_001',
  SYSTEM_REDIS_ERROR: 'SYS_002',
  SYSTEM_UNEXPECTED_ERROR: 'SYS_003',
  
  // Validation Errors
  VALIDATION_FAILED: 'VAL_001',
} as const;

export const ErrorMessages = {
  [ErrorCodes.AUTH_INVALID_CREDENTIALS]: 'Invalid credentials provided',
  [ErrorCodes.AUTH_SESSION_EXPIRED]: 'Your session has expired. Please login again',
  [ErrorCodes.AUTH_INSUFFICIENT_PERMISSIONS]: 'You do not have permission to perform this action',
  [ErrorCodes.FILE_UPLOAD_FAILED]: 'File upload failed. Please try again',
  [ErrorCodes.FILE_TOO_LARGE]: 'File size exceeds the maximum limit',
  [ErrorCodes.FILE_INVALID_TYPE]: 'Invalid file type. Only PDF files are allowed',
  [ErrorCodes.FILE_PROCESSING_FAILED]: 'Failed to process the PDF file',
  [ErrorCodes.FILE_NOT_FOUND]: 'The requested file was not found',
  [ErrorCodes.RATE_LIMIT_EXCEEDED]: 'Too many requests. Please try again later',
  [ErrorCodes.SYSTEM_DATABASE_ERROR]: 'Database operation failed',
  [ErrorCodes.SYSTEM_REDIS_ERROR]: 'Cache operation failed',
  [ErrorCodes.SYSTEM_UNEXPECTED_ERROR]: 'An unexpected error occurred',
  [ErrorCodes.VALIDATION_FAILED]: 'Input validation failed',
} as const;
