import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import FinancialAnalysisDashboard from '../components/FinancialAnalysisDashboard';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export default function FinancialAnalysis() {
  const { documentId } = useParams();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!documentId) {
      setError('No document ID provided');
      setLoading(false);
      return;
    }

    fetchDocument();
  }, [documentId]);

  const fetchDocument = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem('userId') || 'user123';
      const response = await axios.get(
        `${API_BASE_URL}/documents/${documentId}`,
        {
          headers: { 'x-user-id': userId }
        }
      );

      if (response.data.success) {
        setDocument(response.data.document);
      }
    } catch (err) {
      console.error('Error fetching document:', err);
      setError(err.response?.data?.error || 'Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-2xl mx-auto mt-8">
        <h3 className="text-red-900 font-semibold mb-2">Error</h3>
        <p className="text-red-800">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Financial Analysis
        </h1>
        {document && (
          <div className="mt-4 text-sm text-gray-600">
            <p>File: <strong>{document.originalName}</strong></p>
            <p>Uploaded: <strong>{new Date(document.uploadedAt).toLocaleDateString()}</strong></p>
          </div>
        )}
      </div>

      {/* Financial Dashboard */}
      {documentId && (
        <FinancialAnalysisDashboard 
          documentId={documentId}
          onDataLoaded={(data) => {
            console.log('Financial data loaded:', data);
          }}
        />
      )}
    </div>
  );
}
