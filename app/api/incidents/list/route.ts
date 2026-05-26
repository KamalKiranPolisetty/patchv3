import { NextRequest, NextResponse } from 'next/server';
import { getIncidentsCollection } from '@/lib/models';
import { getSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const incidentsCollection = await getIncidentsCollection();
    
    const incidents = await incidentsCollection
      .find({ userId: session.userId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(
      { 
        incidents: incidents.map(incident => ({
          _id: incident._id?.toString(),
          incidentId: incident.incidentId,
          category: incident.category,
          subCategory: incident.subCategory,
          status: incident.status,
          priority: incident.priority,
          createdAt: incident.createdAt,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Fetch incidents error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
