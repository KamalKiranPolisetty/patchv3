import { NextRequest, NextResponse } from 'next/server';
import { getDocumentsCollection, getDatabase } from '@/lib/models';
import { getSession } from '@/lib/session';
import { promises as fs } from 'fs';
import path from 'path';
import { PDFLoader } from 'langchain/document_loaders/fs/pdf';
import { OllamaEmbeddings } from '@langchain/community/embeddings/ollama';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const tileCategory = formData.get('tileCategory') as string;

    if (!file || !tileCategory) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save temporarily
    const tempPath = path.join('/tmp', file.name);
    await fs.writeFile(tempPath, buffer);

    try {
      // Extract text from PDF
      const loader = new PDFLoader(tempPath);
      const docs = await loader.load();
      
      let extractedText = '';
      if (docs.length > 0) {
        extractedText = docs[0].pageContent;
      }

      // Clean up temp file
      await fs.unlink(tempPath);

      // Store in MongoDB
      const documentsCollection = await getDocumentsCollection();
      
      const documentData = {
        userId: session.userId,
        tileCategory,
        fileName: file.name,
        extractedText,
        uploadDate: new Date(),
      };

      const result = await documentsCollection.insertOne(documentData);

      return NextResponse.json(
        { 
          success: true,
          documentId: result.insertedId.toString(),
          message: 'File uploaded successfully',
        },
        { status: 200 }
      );
    } catch (extractError) {
      // Clean up temp file even on error
      try {
        await fs.unlink(tempPath);
      } catch (cleanupError) {
        // Ignore cleanup errors
      }

      console.error('PDF extraction error:', extractError);
      return NextResponse.json(
        { error: 'Failed to process PDF file' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
