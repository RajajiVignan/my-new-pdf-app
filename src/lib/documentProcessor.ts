import { Redis } from 'ioredis';
import { prisma } from './db';

const redis = new Redis(process.env.REDIS_URL!);
const OLLAMA_API_URL = process.env.OLLAMA_API_URL || 'http://localhost:11434/api';

interface ProcessingJob {
  fileId: string;
  userId: string;
  priority: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  startTime?: Date;
  endTime?: Date;
  error?: string;
}

export class DocumentProcessor {
  private processingQueue: string = 'pdf:processing:queue';
  private processingSet: string = 'pdf:processing:active';
  private maxConcurrent: number = 3;

  async queueDocument(fileId: string, userId: string, priority: number = 1): Promise<void> {
    const job: ProcessingJob = {
      fileId,
      userId,
      priority,
      status: 'pending',
    };

    // Add to queue with priority
    await redis.zadd(this.processingQueue, priority, JSON.stringify(job));
    
    // Trigger processing if not already running
    this.processQueue().catch(console.error);
  }

  private async processQueue(): Promise<void> {
    // Check if we're already at max concurrent processing
    const activeCount = await redis.scard(this.processingSet);
    if (activeCount >= this.maxConcurrent) {
      return;
    }

    // Get next job from queue
    const nextJob = await redis.zpopmin(this.processingQueue);
    if (!nextJob || nextJob.length === 0) {
      return;
    }

    const job: ProcessingJob = JSON.parse(nextJob[0]);
    job.startTime = new Date();
    job.status = 'processing';

    // Add to active processing set
    await redis.sadd(this.processingSet, job.fileId);

    try {
      // Get file content
      const file = await prisma.file.findUnique({
        where: { id: job.fileId },
      });

      if (!file) {
        throw new Error('File not found');
      }

      // Process with Ollama in the background
      const response = await fetch(`${OLLAMA_API_URL}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama2',
          prompt: `Analyze this medical document and extract key information: ${file.title}`,
          system: 'You are a medical document analyzer. Extract and summarize key clinical trial information.',
          stream: false,
        }),
      });

      if (!response.ok) {
        throw new Error('Ollama processing failed');
      }

      const result = await response.json();

      // Store analysis results
      await prisma.fileAnalysis.create({
        data: {
          fileId: job.fileId,
          analysis: result.response,
          processingTime: Date.now() - job.startTime.getTime(),
        },
      });

      job.status = 'completed';
      job.endTime = new Date();
    } catch (error) {
      job.status = 'failed';
      job.error = error.message;
      job.endTime = new Date();
      console.error(`Processing error for file ${job.fileId}:`, error);
    } finally {
      // Remove from active processing set
      await redis.srem(this.processingSet, job.fileId);
      
      // Update analytics
      await trackFileAccess(job.fileId, job.userId, 'process', {
        success: job.status === 'completed',
        processingTime: job.endTime!.getTime() - job.startTime!.getTime(),
        errorMessage: job.error,
      });

      // Process next in queue
      this.processQueue().catch(console.error);
    }
  }

  async getProcessingStatus(fileId: string): Promise<{
    status: string;
    position?: number;
    estimatedTime?: number;
  }> {
    // Check if file is being processed
    const isProcessing = await redis.sismember(this.processingSet, fileId);
    if (isProcessing) {
      return { status: 'processing' };
    }

    // Check queue position
    const queue = await redis.zrange(this.processingQueue, 0, -1, 'WITHSCORES');
    for (let i = 0; i < queue.length; i += 2) {
      const job = JSON.parse(queue[i]);
      if (job.fileId === fileId) {
        return {
          status: 'queued',
          position: Math.floor(i / 2) + 1,
          estimatedTime: Math.floor(i / 2) * 30, // Rough estimate: 30 seconds per file
        };
      }
    }

    // Check if already processed
    const analysis = await prisma.fileAnalysis.findFirst({
      where: { fileId },
    });

    return {
      status: analysis ? 'completed' : 'not_found',
    };
  }
}

export const documentProcessor = new DocumentProcessor();
