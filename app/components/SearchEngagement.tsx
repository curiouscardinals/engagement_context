"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getEngagement } from "../actions/getEngagement";

// Define more specific types for complex objects
interface LearningGoal {
  id: string;
  goal: string;
  status: string;
}

interface WeeklyRoadmapItem {
  title?: string;
  description?: string;
  resources?: string[];
  week?: number;
  [key: string]: unknown;
}

interface EngagementData {
  uuid: string;
  title: string;
  mentorName: string | null;
  studentName: string | null;
  status: string;
  contractType: string;
  description: string;
  createdAt: string;
  discipline: string | null;
  topic: string | null;
  consultCall: {
    meetingTranscript: string | null;
    salesNotes: string | null;
  } | null;
  studentProfile: {
    rawDocumentText: string | null;
  } | null;
  learningPlan: {
    learningGoal: string;
    learningGoals: LearningGoal[];
    weeklyRoadmap: WeeklyRoadmapItem[];
    createdAt: string;
  } | null;
  completedSessionsCount: number;
  sessionNotes: string[];
  sessionTranscripts: {
    date: string;
    utterances: string[];
  }[];
}

// Inner component that uses searchParams
function SearchEngagementContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [uuid, setUuid] = useState(searchParams.get("uuid") || "");
  const [engagement, setEngagement] = useState<EngagementData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Effect to handle initial load and URL parameter changes
  useEffect(() => {
    const uuidFromUrl = searchParams.get("uuid");
    if (uuidFromUrl) {
      setUuid(uuidFromUrl);
      handleSearch(uuidFromUrl);
    }
  }, [searchParams]);

  async function handleSearch(searchUuid: string) {
    setLoading(true);
    setError("");
    setEngagement(null);

    try {
      const data = await getEngagement(searchUuid);
      // Cast the data to the expected type since we know its structure
      setEngagement(data as unknown as EngagementData);
      if (!data) {
        setError("No engagement found with this UUID");
      }
    } catch (err) {
      setError("Error fetching engagement data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Update URL with the new UUID
    router.push(`?uuid=${encodeURIComponent(uuid)}`);
  }

  const copyToClipboard = async () => {
    if (engagement) {
      try {
        await navigator.clipboard.writeText(
          JSON.stringify(engagement, null, 2)
        );
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000); // Reset after 2 seconds
      } catch (err) {
        console.error("Failed to copy: ", err);
      }
    }
  };

  return (
    <div className="bg-white">
      <form onSubmit={onSubmit} className="mb-8">
        <div className="flex gap-4">
          <input
            type="text"
            value={uuid}
            onChange={(e) => setUuid(e.target.value)}
            placeholder="Enter engagement UUID"
            className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-500"
          />
          <button
            type="submit"
            disabled={loading || !uuid}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 mb-4 text-red-700 bg-red-50 rounded-lg border border-red-100">
          {error}
        </div>
      )}

      {engagement && (
        <div className="relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={copyToClipboard}
              className="px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 flex items-center gap-1 text-sm"
              aria-label="Copy to clipboard"
            >
              {copySuccess ? "Copied!" : "Copy"}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {copySuccess ? (
                  <>
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </>
                ) : (
                  <>
                    <rect
                      x="9"
                      y="9"
                      width="13"
                      height="13"
                      rx="2"
                      ry="2"
                    ></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </>
                )}
              </svg>
            </button>
          </div>
          <pre className="bg-gray-800 text-gray-100 p-4 rounded-lg overflow-auto">
            {JSON.stringify(engagement, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

// Exported component wrapped in Suspense
export function SearchEngagement() {
  return (
    <Suspense fallback={<div className="p-4">Loading search component...</div>}>
      <SearchEngagementContent />
    </Suspense>
  );
}
