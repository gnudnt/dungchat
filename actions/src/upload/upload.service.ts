import { Injectable } from '@nestjs/common';
import { Express } from 'express';

@Injectable()
export class UploadService {


  async upload(file: Express.Multer.File): Promise<string> {
 
    const mockUrl = `https://studybuddy.s3.aws/files/${Date.now()}-${file.originalname}`;
    

    
    return mockUrl;
  }
}