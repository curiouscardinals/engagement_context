"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getEngagement } from "../actions/getEngagement";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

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

interface SessionTranscript {
  date: string;
  utterances: string[];
}

interface CalendarEvent {
  id: string;
  status: string;
  scheduledDate: string;
  startTime?: string;
  endTime?: string;
  title?: string;
}

interface EngagementData {
  uuid: string;
  title: string;
  mentorName: string | null;
  studentName: string | null;
  mentorFirst: string | null;
  studentFirst: string | null;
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
  futureSessionCount: number;
  futureSessionDates: string[];
  sessionNotes: string[];
  sessionTranscripts: SessionTranscript[];
  calendarEvents?: CalendarEvent[];
}

// Enhanced engagement data with custom computed fields
interface EnhancedEngagementData extends EngagementData, GenericObject {
  lastSessionTranscript: string[] | null;
}

// Define a type for generic objects that accept any key-value pair
interface GenericObject {
  [key: string]: unknown;
}

// Function to get nested property value from an object using a path string
function getValueByPath(obj: GenericObject, path: string): unknown {
  // Handle custom paths first
  if (path === "today") {
    return new Date().toISOString().split("T")[0]; // Returns YYYY-MM-DD
  }

  const parts = path.split(".");
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return null;
    current = current[part as keyof typeof current] as GenericObject;
  }

  return current;
}

// Function to get the last session transcript as an array of strings
function getLastSessionTranscript(engagement: EngagementData): string[] | null {
  if (
    !engagement.sessionTranscripts ||
    engagement.sessionTranscripts.length === 0
  ) {
    return null;
  }

  // Sort sessions by date (newest first)
  const sortedSessions = [...engagement.sessionTranscripts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const latestSession = sortedSessions[0];

  if (!latestSession.utterances || latestSession.utterances.length === 0) {
    return null;
  }

  // Just return the utterances array directly
  return latestSession.utterances;
}

// Function to enhance engagement data with computed fields
function enhanceEngagementData(
  engagement: EngagementData
): EnhancedEngagementData {
  return {
    ...engagement,
    lastSessionTranscript: getLastSessionTranscript(engagement),
  };
}

// Function to extract available paths from an object recursively
function extractPaths(obj: GenericObject, prefix = ""): string[] {
  if (!obj || typeof obj !== "object") return [];

  let paths: string[] = [];

  Object.entries(obj).forEach(([key, value]) => {
    const currentPath = prefix ? `${prefix}.${key}` : key;

    // Add the current path
    paths.push(currentPath);

    // If the value is an object and not null, recursively extract paths
    if (value && typeof value === "object" && !Array.isArray(value)) {
      paths = [...paths, ...extractPaths(value as GenericObject, currentPath)];
    }
  });

  return paths;
}

// Component to display available @mentions
function MentionsList({
  engagement,
  onMentionClick,
}: {
  engagement: EnhancedEngagementData | null;
  onMentionClick: (mention: string) => void;
}) {
  if (!engagement) return null;

  const paths = extractPaths(engagement);

  // Add custom mentions section with the lastSessionTranscript
  const customMentions = ["lastSessionTranscript", "today"];

  return (
    <div className="border rounded-none w-full bg-white">
      <div className="p-3 bg-gray-100 border-b">
        <h3 className="text-sm font-medium text-gray-700">
          Available @mentions
        </h3>
        <p className="text-xs text-gray-500">Click to insert</p>
      </div>
      <ScrollArea className="h-[300px]">
        <div className="p-2">
          {/* Custom mentions section */}
          {customMentions.length > 0 && (
            <div className="mb-3">
              <div className="px-2 py-1 text-xs font-medium text-gray-500 uppercase">
                Custom Mentions
              </div>
              {customMentions.map((mention) => (
                <button
                  key={mention}
                  onClick={() => onMentionClick(mention)}
                  className="block w-full text-left px-2 py-1.5 text-sm hover:bg-gray-100 rounded text-gray-800 font-medium"
                >
                  @{mention}
                </button>
              ))}
              <div className="my-2 border-t border-gray-200"></div>
            </div>
          )}

          {/* Standard paths from engagement data */}
          <div>
            <div className="px-2 py-1 text-xs font-medium text-gray-500 uppercase">
              Data Fields
            </div>
            {paths.map((path) => (
              <button
                key={path}
                onClick={() => onMentionClick(path)}
                className="block w-full text-left px-2 py-1.5 text-sm hover:bg-gray-100 rounded text-gray-800"
              >
                @{path}
              </button>
            ))}
          </div>
        </div>
        <ScrollBar
          orientation="vertical"
          className="w-[10px] [&>div]:bg-gray-500 [&>div]:opacity-50"
        />
      </ScrollArea>
    </div>
  );
}

// Inner component that uses searchParams
function SearchEngagementContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [uuid, setUuid] = useState(searchParams.get("uuid") || "");
  const [engagement, setEngagement] = useState<EnhancedEngagementData | null>(
    null
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Template editor states
  const [templateInput, setTemplateInput] = useState("");
  const [templateOutput, setTemplateOutput] = useState("");

  // Define processTemplate as a useCallback to prevent recreation on each render
  const processTemplate = useCallback(() => {
    if (!engagement || templateInput.trim() === "") {
      setTemplateOutput("");
      return;
    }

    // Replace @mentions with actual values from engagement data
    const processed = templateInput.replace(
      /@([a-zA-Z0-9.]+)/g,
      (match, path) => {
        const value = getValueByPath(engagement, path);
        if (value === null || value === undefined) return match;

        // Format value based on type
        if (typeof value === "object") {
          return JSON.stringify(value, null, 2);
        }
        return String(value);
      }
    );

    setTemplateOutput(processed);
  }, [engagement, templateInput]);

  // Effect to handle initial load and URL parameter changes
  useEffect(() => {
    const uuidFromUrl = searchParams.get("uuid");
    if (uuidFromUrl) {
      setUuid(uuidFromUrl);
      handleSearch(uuidFromUrl);
    }
  }, [searchParams]);

  // Effect to process template when input or engagement data changes
  useEffect(() => {
    if (engagement) {
      if (templateInput.trim() === "") {
        setTemplateOutput("");
      } else {
        processTemplate();
      }
    }
  }, [templateInput, engagement, processTemplate]);

  async function handleSearch(searchUuid: string) {
    setLoading(true);
    setError("");
    setEngagement(null);
    setTemplateOutput("");

    try {
      const data = await getEngagement(searchUuid);
      if (!data) {
        setError("No engagement found with this UUID");
      } else {
        // Enhance the engagement data with computed fields
        const enhancedData = enhanceEngagementData(
          data as unknown as EngagementData
        );
        setEngagement(enhancedData);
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

  const copyTemplateOutput = async () => {
    try {
      await navigator.clipboard.writeText(templateOutput);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy template output: ", err);
    }
  };

  const handleMentionClick = (mention: string) => {
    // Insert the @mention at the current cursor position or append to the end
    setTemplateInput((prev) => prev + `@${mention} `);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Search form */}
      <div className="bg-white w-full">
        <form onSubmit={onSubmit} className="mb-8">
          <div className="flex gap-4">
            <input
              type="text"
              value={uuid}
              onChange={(e) => setUuid(e.target.value)}
              placeholder="Enter engagement UUID"
              className="flex-1 px-4 py-2 border rounded-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-500"
            />
            <button
              type="submit"
              disabled={loading || !uuid}
              className="px-6 py-2 bg-[#111827] text-white rounded-none hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div className="p-4 mb-4 text-red-700 bg-red-50 rounded-none border border-red-100">
            {error}
          </div>
        )}
      </div>

      {engagement && (
        <>
          {/* Template editor with mentions list */}
          <div className="w-full">
            <h2 className="text-xl font-semibold mb-2 text-gray-900">
              Template Editor
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Type text and use @key.path to insert data from the engagement
              (e.g. @title, @mentorName, @learningPlan.learningGoal)
            </p>

            <div className="flex gap-6">
              {/* Main editor column */}
              <div className="flex-1">
                <div className="mb-4">
                  <textarea
                    value={templateInput}
                    onChange={(e) => setTemplateInput(e.target.value)}
                    placeholder="Enter template text with @mentions... (e.g. Engagement @title is mentored by @mentorName)"
                    className="w-full px-4 py-2 border rounded-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 h-40 resize-none"
                  />
                </div>

                <div className="relative mb-8">
                  <h3 className="text-lg font-semibold mb-2 text-gray-900">
                    Output
                  </h3>
                  {templateOutput && (
                    <div className="absolute top-0 right-0 z-10">
                      <button
                        onClick={copyTemplateOutput}
                        className="px-3 py-1 bg-gray-700 text-white rounded-none hover:bg-gray-600 flex items-center gap-1 text-sm"
                        aria-label="Copy template output"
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
                  )}
                  <div className="border rounded-none overflow-hidden">
                    <ScrollArea className="h-[200px] w-full">
                      <div className="w-full bg-white p-4 text-gray-900">
                        {templateOutput ? (
                          <p className="whitespace-pre-wrap">
                            {templateOutput}
                          </p>
                        ) : (
                          <p className="text-gray-500">
                            Template output will appear here
                          </p>
                        )}
                      </div>
                      <div className="bg-transparent">
                        <ScrollBar
                          orientation="horizontal"
                          className="h-[10px] [&>div]:bg-gray-500 [&>div]:opacity-50"
                        />
                      </div>
                      <div className="bg-transparent">
                        <ScrollBar
                          orientation="vertical"
                          className="w-[10px] [&>div]:bg-gray-500 [&>div]:opacity-50"
                        />
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </div>

              {/* Mentions sidebar */}
              <div className="w-64">
                <MentionsList
                  engagement={engagement}
                  onMentionClick={handleMentionClick}
                />
              </div>
            </div>
          </div>

          {/* JSON output */}
          <div className="relative w-full">
            <h3 className="text-lg font-semibold mb-2 text-gray-900">
              Raw JSON Data
            </h3>
            <div className="absolute top-0 right-0 z-10">
              <button
                onClick={copyToClipboard}
                className="px-3 py-1 bg-gray-700 text-white rounded-none hover:bg-gray-600 flex items-center gap-1 text-sm"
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
            <div className="border rounded-none overflow-hidden">
              <ScrollArea className="h-[500px] w-full whitespace-nowrap">
                <div className="w-max bg-gray-800 text-gray-100 p-4">
                  <pre>{JSON.stringify(engagement, null, 2)}</pre>
                </div>
                <div className="bg-transparent">
                  <ScrollBar
                    orientation="horizontal"
                    className="h-[10px] [&>div]:bg-gray-500 [&>div]:opacity-50"
                  />
                </div>
                <div className="bg-transparent">
                  <ScrollBar
                    orientation="vertical"
                    className="w-[10px] [&>div]:bg-gray-500 [&>div]:opacity-50"
                  />
                </div>
              </ScrollArea>
            </div>
          </div>
        </>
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
