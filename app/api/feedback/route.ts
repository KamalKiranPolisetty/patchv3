import { NextRequest, NextResponse } from 'next/server';
import { getFeedbackCollection, getIncidentsCollection } from '@/lib/models';
import { getSession } from '@/lib/session';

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
    const { incidentId, rating } = body;

    if (!incidentId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Invalid feedback data' },
        { status: 400 }
      );
    }

    const incidentsCollection = await getIncidentsCollection();
    
    // Find the incident
    const incident = await incidentsCollection.findOne({
      incidentId,
      userId: session.userId,
    });

    if (!incident) {
      return NextResponse.json(
        { error: 'Incident not found' },
        { status: 404 }
      );
    }

    // Update incident with feedback
    await incidentsCollection.updateOne(
      { incidentId },
      {
        $set: {
          feedbackRating: rating,
          updatedAt: new Date(),
        },
      }
    );

    // Create feedback record
    const feedbackCollection = await getFeedbackCollection();
    await feedbackCollection.insertOne({
      incidentId: incident._id!,
      rating,
      submittedAt: new Date(),
    });

    return NextResponse.json(
      { 
        success: true,
        message: 'Feedback submitted successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Feedback error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
