import { NextRequest, NextResponse } from 'next/server';
import { getIncidentsCollection, getDocumentsCollection } from '@/lib/models';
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
    const { incidentId, message } = body;

    if (!incidentId || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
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

    // Get linked documents for RAG
    const documentsCollection = await getDocumentsCollection();
    const documents = await documentsCollection.find({
      _id: { $in: incident.linkedDocuments },
    }).toArray();

    // Build context from documents
    let context = '';
    if (documents.length > 0) {
      context = documents.map(doc => `Document: ${doc.fileName}\nContent: ${doc.extractedText}`).join('\n\n');
    }

    // Get conversation history
    const conversationHistory = incident.conversationHistory.map(msg => 
      `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
    ).join('\n');

    // Construct prompt for Ollama
    const prompt = `You are a helpful AI assistant for Patch, a support ticketing system. Use the following context to answer the user's question.

Context from uploaded documents:
${context}

Previous conversation:
${conversationHistory}

User's current question: ${message}

Please provide a helpful response based on the context and conversation history. If the issue is resolved, say "Awesome, glad that worked! Is there anything else I can help with?" and update status to Resolved. If you cannot resolve the issue, say "I wasn't able to resolve the issue. I'm escalating this to our Trusted Experts for hands-on support." and update status to In Progress.`;

    // Call Ollama API
    try {
      const ollamaResponse = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gemma4:31b-cloud',
          prompt,
          stream: false,
        }),
      });

      if (!ollamaResponse.ok) {
        throw new Error('Ollama API error');
      }

      const ollamaData = await ollamaResponse.json();
      const aiResponse = ollamaData.response;

      // Update conversation history
      const updatedConversationHistory = [
        ...incident.conversationHistory,
        { role: 'user', content: message, timestamp: new Date() },
        { role: 'assistant', content: aiResponse, timestamp: new Date() },
      ];

      // Determine if issue is resolved or needs escalation
      let newStatus = incident.status;
      let lastupdatedby = 'Patch agent';

      if (aiResponse.includes('Awesome, glad that worked!') || aiResponse.includes('resolved')) {
        newStatus = 'Resolved';
      } else if (aiResponse.includes('escalat') || aiResponse.includes('Trusted Experts')) {
        newStatus = 'In Progress';
        lastupdatedby = 'L2 Team';
      }

      // Update incident in database
      await incidentsCollection.updateOne(
        { incidentId },
        {
          $set: {
            conversationHistory: updatedConversationHistory,
            status: newStatus,
            lastupdatedby,
            updatedAt: new Date(),
          },
        }
      );

      // Fetch updated incident
      const updatedIncident = await incidentsCollection.findOne({ incidentId });

      return NextResponse.json(
        { 
          success: true,
          incident: {
            _id: updatedIncident?._id?.toString(),
            incidentId: updatedIncident?.incidentId,
            category: updatedIncident?.category,
            subCategory: updatedIncident?.subCategory,
            status: updatedIncident?.status,
            priority: updatedIncident?.priority,
            urgency: updatedIncident?.urgency,
            impact: updatedIncident?.impact,
            userName: updatedIncident?.userName,
            storeName: updatedIncident?.storeName,
            location: updatedIncident?.location,
            linkedDocuments: updatedIncident?.linkedDocuments,
            conversationHistory: updatedIncident?.conversationHistory,
            feedbackRating: updatedIncident?.feedbackRating,
            lastupdatedby: updatedIncident?.lastupdatedby,
            createdAt: updatedIncident?.createdAt,
          },
        },
        { status: 200 }
      );
    } catch (ollamaError) {
      console.error('Ollama API error:', ollamaError);
      
      // Fallback response if Ollama is unavailable
      const fallbackResponse = "I'm having trouble connecting to our AI support system. Please try again later.";
      
      const updatedConversationHistory = [
        ...incident.conversationHistory,
        { role: 'user', content: message, timestamp: new Date() },
        { role: 'assistant', content: fallbackResponse, timestamp: new Date() },
      ];

      await incidentsCollection.updateOne(
        { incidentId },
        {
          $set: {
            conversationHistory: updatedConversationHistory,
            updatedAt: new Date(),
          },
        }
      );

      const updatedIncident = await incidentsCollection.findOne({ incidentId });

      return NextResponse.json(
        { 
          success: true,
          incident: {
            _id: updatedIncident?._id?.toString(),
            incidentId: updatedIncident?.incidentId,
            category: updatedIncident?.category,
            subCategory: updatedIncident?.subCategory,
            status: updatedIncident?.status,
            priority: updatedIncident?.priority,
            urgency: updatedIncident?.urgency,
            impact: updatedIncident?.impact,
            userName: updatedIncident?.userName,
            storeName: updatedIncident?.storeName,
            location: updatedIncident?.location,
            linkedDocuments: updatedIncident?.linkedDocuments,
            conversationHistory: updatedIncident?.conversationHistory,
            feedbackRating: updatedIncident?.feedbackRating,
            lastupdatedby: updatedIncident?.lastupdatedby,
            createdAt: updatedIncident?.createdAt,
          },
        },
        { status: 200 }
      );
    }
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500 }
    );
  }
}
