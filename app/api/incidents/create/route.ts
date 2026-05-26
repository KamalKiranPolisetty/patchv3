import { NextRequest, NextResponse } from 'next/server';
import { getIncidentsCollection, getDocumentsCollection, getDatabase } from '@/lib/models';
import { getSession } from '@/lib/session';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { tileCategory, message } = body;

    if (!tileCategory || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Map tile category to incident details
    const categoryMapping: Record<string, { category: string; subCategory: string }> = {
      VDI: { category: 'Software', subCategory: 'VDI' },
      Printer: { category: 'Software', subCategory: 'Printer' },
      Scanner: { category: 'Hardware', subCategory: 'Scanner' },
    };

    const { category, subCategory } = categoryMapping[tileCategory] || {
      category: 'Unknown',
      subCategory: 'Unknown',
    };

    // Fetch user profile (mock for now, would call internal API in production)
    const storeName = 'Store 123'; // Placeholder
    const location = 'New York, NY'; // Placeholder

    // Get linked documents
    const documentsCollection = await getDocumentsCollection();
    const documents = await documentsCollection.find({
      userId: session.userId,
      tileCategory,
    }).toArray();

    const linkedDocumentIds = documents.map(doc => doc._id);

    // Create incident
    const incidentsCollection = await getIncidentsCollection();
    
    const incidentId = uuidv4();
    const incidentData = {
      incidentId,
      userId: session.userId,
      userName: session.username,
      storeName,
      location,
      category,
      subCategory,
      priority: 5,
      urgency: 3,
      impact: 3,
      status: 'Open',
      linkedDocuments: linkedDocumentIds,
      conversationHistory: [
        {
          role: 'user',
          content: message,
          timestamp: new Date(),
        },
      ],
      createdAt: new Date(),
    };

    const result = await incidentsCollection.insertOne(incidentData);

    return NextResponse.json(
      { 
        success: true,
        incidentId,
        message: 'Incident created successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Incident creation error:', error);
    return NextResponse.json(
      { error: 'Unable to start session. Please try again.' },
      { status: 500 }
    );
  }
}
