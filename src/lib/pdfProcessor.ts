import { PDFDocument } from 'pdf-lib';
import { createHash } from 'crypto';
import { deflate } from 'zlib';
import { promisify } from 'util';

const deflateAsync = promisify(deflate);

// Keywords that indicate a medical clinical trial document
const CLINICAL_TRIAL_KEYWORDS = [
  // Study Design Keywords
  'clinical trial',
  'study protocol',
  'randomized',
  'double-blind',
  'single-blind',
  'placebo-controlled',
  'crossover design',
  'parallel design',
  'observational study',
  'cohort study',

  // Regulatory & Ethics
  'irb approval',
  'ethics committee',
  'informed consent',
  'regulatory compliance',
  'gcp guidelines',
  'ich guidelines',
  'hipaa compliance',
  'data safety monitoring',

  // Clinical Terms
  'investigator',
  'principal investigator',
  'study coordinator',
  'medical monitor',
  'clinical research',
  'study site',
  'research center',
  'cro',

  // Methodology
  'placebo',
  'efficacy',
  'safety assessment',
  'trial phase',
  'phase i',
  'phase ii',
  'phase iii',
  'phase iv',
  'screening period',
  'washout period',
  'follow-up period',

  // Patient Related
  'patient cohort',
  'subject enrollment',
  'inclusion criteria',
  'exclusion criteria',
  'patient population',
  'demographic data',
  'medical history',

  // Treatment Related
  'intervention group',
  'control group',
  'treatment arm',
  'dose escalation',
  'drug administration',
  'investigational product',
  'comparator',
  'standard of care',

  // Safety & Monitoring
  'adverse events',
  'adverse effects',
  'serious adverse events',
  'safety monitoring',
  'drug safety',
  'toxicity',
  'side effects',
  'safety profile',

  // Data Related
  'primary endpoint',
  'secondary endpoint',
  'statistical analysis',
  'data collection',
  'case report form',
  'ecrf',
  'database lock',
  'interim analysis',

  // Quality Control
  'quality assurance',
  'monitoring plan',
  'audit trail',
  'source data verification',
  'protocol deviation',
  'protocol violation'
];

interface ValidationResult {
  isValid: boolean;
  message?: string;
  content?: string;
}

interface ProcessedPDF {
  compressedData: Buffer;
  encryptedData: Buffer;
  hash: string;
  metadata: {
    pageCount: number;
    title?: string;
    keywords?: string[];
    isEncrypted: boolean;
  };
}

export async function validateAndProcessPDF(fileBuffer: Buffer): Promise<ValidationResult> {
  try {
    // Load the PDF document
    const pdfDoc = await PDFDocument.load(fileBuffer);
    
    // Extract text content from all pages
    const pages = pdfDoc.getPages();
    let fullText = '';
    
    // Validation checks
    const validationRules = [
      // Document structure checks
      {
        check: () => pages.length >= 2,
        message: 'Document must have at least 2 pages'
      },
      {
        check: () => pdfDoc.getPageCount() <= 1000,
        message: 'Document exceeds maximum page limit'
      },

      // Metadata checks
      {
        check: async () => {
          const title = await pdfDoc.getTitle();
          return title && title.trim().length > 0;
        },
        message: 'Document must have a title'
      },
      {
        check: async () => {
          const author = await pdfDoc.getAuthor();
          return author && author.trim().length > 0;
        },
        message: 'Document must have an author'
      },
      {
        check: async () => {
          const keywords = await pdfDoc.getKeywords();
          return keywords && keywords.length > 0;
        },
        message: 'Document must have keywords'
      },

      // Content checks
      {
        check: () => {
          const minKeywords = 3;
          const matchedKeywords = CLINICAL_TRIAL_KEYWORDS.filter(keyword =>
            fullText.toLowerCase().includes(keyword.toLowerCase())
          );
          return matchedKeywords.length >= minKeywords;
        },
        message: 'Document must contain at least 3 clinical trial related keywords'
      },
      {
        check: () => {
          const protocolSection = /protocol\s+number|protocol\s+id|protocol\s+identifier/i;
          return protocolSection.test(fullText);
        },
        message: 'Document must contain protocol identification'
      },
      {
        check: () => {
          const versionSection = /version|revision|amendment/i;
          return versionSection.test(fullText);
        },
        message: 'Document must contain version information'
      },
      {
        check: () => {
          const datePattern = /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2}/;
          return datePattern.test(fullText);
        },
        message: 'Document must contain valid dates'
      },
    ];

    // Extract text content
    for (const page of pages) {
      const textContent = await page.getText();
      fullText += textContent.toLowerCase();
    }

    // Run all validation rules
    for (const rule of validationRules) {
      const isValid = await rule.check();
      if (!isValid) {
        return {
          isValid: false,
          message: rule.message
        };
      }
    }

    // Additional security checks
    const signatureCheck = /electronic\s+signature|digital\s+signature|approved\s+by/i;
    const approvalCheck = /irb\s+approval|ethics\s+committee\s+approval/i;

    const hasSignature = signatureCheck.test(fullText);
    const hasApproval = approvalCheck.test(fullText);

    if (!hasSignature || !hasApproval) {
      return {
        isValid: false,
        message: 'Document must contain proper signatures and approvals'
      };
    }

    return {
      isValid: true,
      content: fullText,
      metadata: {
        title: await pdfDoc.getTitle(),
        author: await pdfDoc.getAuthor(),
        keywords: await pdfDoc.getKeywords(),
        pageCount: pdfDoc.getPageCount(),
        hasSignature,
        hasApproval
      }
    };
  } catch (error) {
    return {
      isValid: false,
      message: 'Invalid PDF document or error during processing'
    };
  }
}

export async function compressAndEncryptPDF(
  fileBuffer: Buffer,
  encryptionKey: Buffer
): Promise<ProcessedPDF> {
  // Compress the PDF using zlib
  const compressedData = await deflateAsync(fileBuffer);

  // Generate a unique IV for encryption
  const iv = crypto.randomBytes(16);

  // Create cipher for encryption
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);

  // Encrypt the compressed data
  const encryptedData = Buffer.concat([
    cipher.update(compressedData),
    cipher.final(),
    iv,
    cipher.getAuthTag()
  ]);

  // Generate hash for integrity check
  const hash = createHash('sha256').update(fileBuffer).digest('hex');

  // Get PDF metadata
  const pdfDoc = await PDFDocument.load(fileBuffer);
  const metadata = {
    pageCount: pdfDoc.getPages().length,
    title: await pdfDoc.getTitle(),
    keywords: await pdfDoc.getKeywords(),
    isEncrypted: true
  };

  return {
    compressedData,
    encryptedData,
    hash,
    metadata
  };
}

export async function decryptAndDecompressPDF(
  encryptedData: Buffer,
  encryptionKey: Buffer
): Promise<Buffer> {
  // Extract IV and auth tag from the encrypted data
  const authTag = encryptedData.slice(-16);
  const iv = encryptedData.slice(-32, -16);
  const data = encryptedData.slice(0, -32);

  // Create decipher
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, iv);
  decipher.setAuthTag(authTag);

  // Decrypt the data
  const decrypted = Buffer.concat([
    decipher.update(data),
    decipher.final()
  ]);

  // Decompress the data
  return new Promise((resolve, reject) => {
    inflate(decrypted, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}
