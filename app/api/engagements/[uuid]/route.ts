import { NextResponse } from "next/server";
import { type NextRequest } from "next/server";

// Create a mock engagement with calendar events
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ uuid: string }> }
) {
  const uuid = await params.then((p) => p.uuid);

  // Mock engagement data
  const mockEngagement = {
    uuid: uuid,
    title: "Test Engagement",
    mentorName: "John Mentor",
    studentName: "Jane Student",
    status: "active",
    contractType: "hourly",
    description: "This is a test engagement",
    createdAt: "2023-01-01",
    discipline: "Computer Science",
    topic: "Web Development",
    consultCall: {
      meetingTranscript: "This is a meeting transcript",
      salesNotes: "These are sales notes",
    },
    studentProfile: {
      rawDocumentText: "This is student profile information",
    },
    learningPlan: {
      learningGoal: "To become a proficient web developer",
      learningGoals: [
        {
          id: "1",
          goal: "Learn HTML/CSS",
          status: "completed",
        },
        {
          id: "2",
          goal: "Learn JavaScript",
          status: "in_progress",
        },
        {
          id: "3",
          goal: "Learn React",
          status: "not_started",
        },
      ],
      weeklyRoadmap: [
        {
          week: 1,
          title: "Fundamentals",
          description: "Learn the basics of web development",
          resources: ["MDN Web Docs", "W3Schools"],
        },
        {
          week: 2,
          title: "JavaScript Basics",
          description: "Learn JavaScript fundamentals",
          resources: ["JavaScript.info", "Eloquent JavaScript"],
        },
      ],
      createdAt: "2023-01-05",
    },
    completedSessionsCount: 2,
    sessionNotes: [
      "2023-01-10: Covered HTML basics and CSS selectors",
      "2023-01-17: Covered JavaScript variables and functions",
    ],
    sessionTranscripts: [
      {
        date: "2023-01-10",
        utterances: [
          "John: Welcome to our first session",
          "Jane: Thank you for having me",
          "John: Let's start with HTML basics",
        ],
      },
      {
        date: "2023-01-17",
        utterances: [
          "John: Today we'll cover JavaScript",
          "Jane: I'm excited to learn",
          "John: Let's start with variables",
        ],
      },
    ],
    calendarEvents: [
      {
        id: "event1",
        title: "Session 1",
        scheduledDate: "2023-01-10",
        startTime: "2023-01-10T14:00:00Z",
        endTime: "2023-01-10T15:00:00Z",
        status: "completed",
      },
      {
        id: "event2",
        title: "Session 2",
        scheduledDate: "2023-01-17",
        startTime: "2023-01-17T14:00:00Z",
        endTime: "2023-01-17T15:00:00Z",
        status: "completed",
      },
      {
        id: "event3",
        title: "Session 3",
        scheduledDate: "2023-01-24",
        startTime: "2023-01-24T14:00:00Z",
        endTime: "2023-01-24T15:00:00Z",
        status: "accepted",
      },
      {
        id: "event4",
        title: "Session 4",
        scheduledDate: "2023-01-31",
        startTime: "2023-01-31T14:00:00Z",
        endTime: "2023-01-31T15:00:00Z",
        status: "accepted",
      },
      {
        id: "event5",
        title: "Session 5",
        scheduledDate: "2023-02-07",
        startTime: "2023-02-07T14:00:00Z",
        endTime: "2023-02-07T15:00:00Z",
        status: "accepted",
      },
    ],
  };

  // Return 404 if not the example or the specific ID
  if (uuid !== "example" && uuid !== "2c7374e1-b64a-446f-91e8-84cf1eebc4f8") {
    return new NextResponse(JSON.stringify({ error: "Engagement not found" }), {
      status: 404,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  return NextResponse.json(mockEngagement);
}
