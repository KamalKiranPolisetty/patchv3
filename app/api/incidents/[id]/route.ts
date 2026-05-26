import { NextRequest, NextResponse } from 'next/server';
import { getIncidentsCollection } from '@/lib/models';
import { getSession } from '@/lib/session';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const incidentsCollection = await getIncidentsCollection();
    
    const incident = await incidentsCollection.findOne({
      incidentId: params.id,
      userId: session.userId,
    });

    if (!incident) {
      return NextResponse.json(
        { error: 'Incident not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { 
        incident: {
          _id: incident._id?.toString(),
          incidentId: incident.incidentId,
          category: incident.category,
          subCategory: incident.subCategory,
          status: incident.status,
          priority: incident.priority,
          urgency: incident.urgency,
          impact: incident.impact,
          userName: incident.userName,
          storeName: incident.storeName,
          location: incident.location,
          linkedDocuments: incident.linkedDocuments,
          conversationHistory: incident.conversationHistory,
          feedbackRating: incident.feedbackRating,
          lastupdatedby: incident.lastupdatedby,
          createdAt: incident.createdAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Fetch incident error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
