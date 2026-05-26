'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface Incident {
  _id: string;
  incidentId: string;
  category: string;
  subCategory: string;
  status: string;
  priority: number;
  urgency: number;
  impact: number;
  userName: string;
  storeName: string;
  location: string;
  linkedDocuments: string[];
  conversationHistory: Message[];
  feedbackRating?: number;
  lastupdatedby?: string;
  createdAt: string;
}

export default function IncidentDetailPage() {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<number>(0);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const params = useParams();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [incident?.conversationHistory]);

  useEffect(() => {
    const fetchIncident = async () => {
      try {
        const response = await fetch(`/api/incidents/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setIncident(data.incident);
        } else {
          router.push('/incidents');
        }
      } catch (error) {
        console.error('Failed to fetch incident:', error);
        router.push('/incidents');
      } finally {
        setLoading(false);
      }
    };

    fetchIncident();
  }, [params.id, router]);

  const handleSendMessage = async () => {
    if (!message.trim() || !incident) return;

    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          incidentId: incident.incidentId,
          message,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setIncident(data.incident);
        setMessage('');
      } else {
        alert('Failed to send message. Please try again.');
      }
    } catch (error) {
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (feedback === 0 || !incident) return;

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          incidentId: incident.incidentId,
          rating: feedback,
        }),
      });

      if (response.ok) {
        setFeedbackSubmitted(true);
        setFeedback(0);
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!incident) {
    return null;
  }

  const isResolved = incident.status === 'Resolved';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header/Summary */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Incident #{incident.incidentId}
          </h1>
          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <span className="text-gray-500">Category:</span>{' '}
              <span className="font-medium">{incident.category}</span>
            </div>
            <div>
              <span className="text-gray-500">Sub-category:</span>{' '}
              <span className="font-medium">{incident.subCategory}</span>
            </div>
            <div>
              <span className="text-gray-500">Status:</span>{' '}
              <span className={`font-medium ${
                incident.status === 'Resolved' ? 'text-green-600' : 'text-blue-600'
              }`}>
                {incident.status}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Priority:</span>{' '}
              <span className="font-medium">{incident.priority}</span>
            </div>
            <div>
              <span className="text-gray-500">Urgency:</span>{' '}
              <span className="font-medium">{incident.urgency}</span>
            </div>
            <div>
              <span className="text-gray-500">Impact:</span>{' '}
              <span className="font-medium">{incident.impact}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Incident Timeline</h2>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
            
            {/* Opened */}
            <div className="relative pl-10 pb-6">
              <div className="absolute left-0 top-1 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-sm font-medium text-gray-900">Opened</h3>
              <p className="text-xs text-gray-500">
                {new Date(incident.createdAt).toLocaleString()}
              </p>
            </div>

            {/* In Progress */}
            {incident.status === 'In Progress' && (
              <div className="relative pl-10 pb-6">
                <div className="absolute left-0 top-1 w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-sm font-medium text-gray-900">In Progress</h3>
                <p className="text-xs text-gray-500">
                  Escalated by {incident.lastupdatedby || 'AI Agent'}
                </p>
              </div>
            )}

            {/* Resolved */}
            {incident.status === 'Resolved' && (
              <div className="relative pl-10">
                <div className="absolute left-0 top-1 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-sm font-medium text-gray-900">Resolved</h3>
                <p className="text-xs text-gray-500">
                  Resolved by {incident.lastupdatedby || 'AI Agent'}
                </p>
                {incident.feedbackRating && (
                  <div className="mt-2">
                    <span className="text-sm font-medium">Rating:</span>{' '}
                    <span className="text-yellow-500">
                      {'★'.repeat(incident.feedbackRating)}{'★'.repeat(5 - incident.feedbackRating)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chat Interface */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="bg-white rounded-xl shadow overflow-hidden flex flex-col h-[60vh]">
          {/* Chat History */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {incident.conversationHistory.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="text-sm">{msg.content}</p>
                  <p className="text-xs opacity-70 mt-1 text-right">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg px-4 py-3">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Feedback Section */}
          {!feedbackSubmitted && isResolved && (
            <div className="bg-gray-50 border-t border-gray-200 p-4">
              <div className="max-w-7xl mx-auto">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  How was this response? Your feedback helps us improve the Patch agent.
                </p>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setFeedback(star)}
                      className={`text-2xl ${
                        star <= feedback ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                      onMouseEnter={() => setFeedback(star)}
                      onMouseLeave={() => setFeedback(0)}
                      data-testid={`feedback-star-${star}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                {feedback > 0 && (
                  <button
                    onClick={handleFeedbackSubmit}
                    className="mt-2 text-sm bg-indigo-600 text-white px-4 py-1 rounded hover:bg-indigo-700"
                    data-testid="feedback-submit-btn"
                  >
                    Submit Feedback
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Chat Input */}
          <div className="border-t border-gray-200 p-4">
            <div className="max-w-7xl mx-auto flex items-center space-x-4">
              <input
                type="text"
                data-testid="chat-detail-input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={isResolved ? 'This incident is resolved' : 'Type your message...'}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                disabled={isResolved || sending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isResolved) {
                    handleSendMessage();
                  }
                }}
              />
              {!isResolved && (
                <button
                  onClick={handleSendMessage}
                  disabled={sending || !message.trim()}
                  className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="chat-detail-send-btn"
                >
                  Send
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
