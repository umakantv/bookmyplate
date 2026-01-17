import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './public/uploads';
const SIGNED_URL_SECRET = process.env.SIGNED_URL_SECRET || 'signed-url-secret-change-in-production';
const SIGNED_URL_EXPIRY = 15 * 60 * 1000; // 15 minutes

export interface FileMetadata {
  fileName: string;
  contentType: string;
  size: number;
}

export interface SignedUrlData {
  signedUrl: string;
  uploadPath: string;
  expiresAt: number;
}

export interface UploadResult {
  success: boolean;
  urlPath?: string;
  error?: string;
}

// Storage class interface similar to S3
export class StorageService {
  private static instance: StorageService;
  private uploadDir: string;

  private constructor() {
    this.uploadDir = UPLOAD_DIR;
  }

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  private generateSignature(path: string, expiresAt: number): string {
    const data = `${path}:${expiresAt}`;
    return crypto.createHmac('sha256', SIGNED_URL_SECRET).update(data).digest('hex');
  }

  private verifySignature(path: string, expiresAt: number, signature: string): boolean {
    const expectedSignature = this.generateSignature(path, expiresAt);
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  async ensureUploadDir(subDir?: string): Promise<void> {
    const dir = subDir ? path.join(this.uploadDir, subDir) : this.uploadDir;
    await fs.mkdir(dir, { recursive: true });
  }

  // Generate a signed URL for upload - similar to S3 pre-signed URLs
  async createSignedUploadUrl(metadata: FileMetadata): Promise<SignedUrlData> {
    const fileExtension = path.extname(metadata.fileName);
    const uniqueFileName = `${uuidv4()}${fileExtension}`;
    const uploadPath = `/uploads/${uniqueFileName}`;
    const expiresAt = Date.now() + SIGNED_URL_EXPIRY;
    const signature = this.generateSignature(uploadPath, expiresAt);

    // The signed URL is used by client to upload the file
    const signedUrl = `/api/upload?path=${encodeURIComponent(uploadPath)}&expires=${expiresAt}&signature=${signature}`;

    return {
      signedUrl,
      uploadPath,
      expiresAt,
    };
  }

  // Verify signed URL and process upload
  async processUpload(
    signedPath: string,
    expiresAt: number,
    signature: string,
    fileBuffer: Buffer
  ): Promise<UploadResult> {
    // Verify signature
    if (!this.verifySignature(signedPath, expiresAt, signature)) {
      return { success: false, error: 'Invalid signature' };
    }

    // Check expiry
    if (Date.now() > expiresAt) {
      return { success: false, error: 'Signed URL has expired' };
    }

    // Ensure directory exists
    await this.ensureUploadDir();

    // Remove leading /uploads/ from path
    const fileName = signedPath.replace('/uploads/', '');
    const filePath = path.join(this.uploadDir, fileName);

    // Write file
    await fs.writeFile(filePath, fileBuffer);

    return {
      success: true,
      urlPath: signedPath,
    };
  }

  // Delete a file
  async deleteFile(urlPath: string): Promise<boolean> {
    try {
      const fileName = urlPath.replace('/uploads/', '');
      const filePath = path.join(this.uploadDir, fileName);
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  // Get file path for reading
  getFilePath(urlPath: string): string {
    const fileName = urlPath.replace('/uploads/', '');
    return path.join(this.uploadDir, fileName);
  }
}

export const storage = StorageService.getInstance();
