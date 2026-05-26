'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  username: string;
}

interface Tile {
  id: string;
  label: string;
  description: string;
  icon: string;
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const router = useRouter();

  const tiles: Tile[] = [
    { id: 'VDI', label: 'VDI', description: 'Virtual Desktop Infrastructure', icon: '💻' },
    { id: 'Printer', label: 'Printer', description: 'Printers and printing issues', icon: '🖨️' },
    { id: 'Scanner', label: 'Scanner', description: 'Scanners and document imaging', icon: '📱' },
  ];

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/check-session');
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          router.push('/login');
        }
      } catch (error) {
        console.error('Failed to fetch user:', error);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleTileSelect = (tileId: string) => {
    setSelectedTile(tileId === selectedTile ? null : tileId);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, tileId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
      alert('Only PDF files are supported');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds 10MB limit');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('tileCategory', tileId);

    try {
      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        alert('File uploaded successfully!');
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Upload failed');
      }
    } catch (error) {
      alert('Upload failed. Please try again.');
    }
  };

  const handleSendMessage = async () => {
    if (!chatMessage.trim()) return;

    try {
      const response = await fetch('/api/incidents/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tileCategory: selectedTile,
          message: chatMessage,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/incidents/${data.incidentId}`);
        router.refresh();
      } else {
        alert('Unable to start session. Please try again.');
      }
    } catch (error) {
      alert('Unable to start session. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Welcome Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, <span data-testid="home-username">{user.username}</span>!
        </h1>
        <p className="text-gray-600 mt-1">
          Select a category and upload any relevant documents to get started
        </p>
      </div>

      {/* Category Grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Select an Issue Category
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tiles.map((tile) => (
            <div
              key={tile.id}
              data-testid={`tile-${tile.id}`}
              onClick={() => handleTileSelect(tile.id)}
              className={`
                relative bg-white rounded-xl border-2 p-6 cursor-pointer transition-all duration-200
                ${selectedTile === tile.id 
                  ? 'border-indigo-600 shadow-lg bg-indigo-50' 
                  : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'}
              `}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="text-4xl">{tile.icon}</div>
                <div className={`
                  w-6 h-6 rounded-full flex items-center justify-center transition-colors
                  ${selectedTile === tile.id ? 'bg-indigo-600' : 'bg-gray-200'}
                `}>
                  {selectedTile === tile.id && (
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{tile.label}</h3>
              <p className="text-gray-600 text-sm">{tile.description}</p>
              
              <div className="mt-6">
                <label className={`
                  flex items-center justify-center w-full px-4 py-2 rounded-lg border-2 border-dashed transition-colors
                  ${selectedTile === tile.id
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    : 'border-gray-300 text-gray-600 hover:border-indigo-400 hover:bg-gray-50'}
                `}>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, tile.id)}
                    data-testid={`upload-${tile.id}`}
                  />
                  <span className="mr-2">📄</span>
                  Upload PDF
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fixed Bottom Chat Input */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center space-x-4">
            <input
              type="text"
              data-testid="chat-input"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Describe your issue..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSendMessage();
                }
              }}
            />
            <button
              onClick={handleSendMessage}
              data-testid="chat-send-btn"
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              Send
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Select a category and upload documents before sending your first message
          </p>
        </div>
      </div>
    </div>
  );
}
