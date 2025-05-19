"use server";

import { prisma } from "../lib/prisma";
import { format } from "date-fns";

// Define types for the complex objects
interface WeeklyRoadmapItem {
  complete?: boolean;
  [key: string]: unknown;
}

interface TranscriptEntry {
  firstName: string;
  text: string;
}

export async function getEngagement(uuid: string) {
  try {
    const engagement = await prisma.engagements.findUnique({
      where: { uuid },
      select: {
        uuid: true,
        title: true,
        status: true,
        contractType: true,
        description: true,
        createdAt: true,
        disciplineUuid: true,
        topicUuid: true,
        engagementProposalUuid: true,
        learningPlanUuid: true,
      },
    });

    if (!engagement) {
      return null;
    }

    // Format createdAt date
    const formattedCreatedAt = format(
      new Date(engagement.createdAt),
      "yyyy-MM-dd"
    );

    // Get discipline name if available
    let disciplineName = null;
    if (engagement.disciplineUuid) {
      const discipline = await prisma.disciplines.findUnique({
        where: { uuid: engagement.disciplineUuid },
        select: { name: true },
      });
      disciplineName = discipline?.name || null;
    }

    // Get topic name if available
    let topicName = null;
    if (engagement.topicUuid) {
      const topic = await prisma.topics.findUnique({
        where: { uuid: engagement.topicUuid },
        select: { name: true },
      });
      topicName = topic?.name || null;
    }

    // Get call transcript data if available
    let consultCall = null;
    if (engagement.engagementProposalUuid) {
      const proposal = await prisma.engagement_proposals.findUnique({
        where: { uuid: engagement.engagementProposalUuid },
        select: { callTranscriptUuid: true },
      });

      if (proposal?.callTranscriptUuid) {
        const transcript = await prisma.call_transcripts.findUnique({
          where: { uuid: proposal.callTranscriptUuid },
          select: {
            meetingTranscript: true,
            salesNotes: true,
          },
        });

        if (transcript) {
          consultCall = {
            meetingTranscript: transcript.meetingTranscript,
            salesNotes: transcript.salesNotes,
          };
        }
      }
    }

    // Get associated student UUIDs for this engagement
    const userEngagements = await prisma.users_engagements.findMany({
      where: { engagementUuid: uuid },
      select: { userUuid: true },
    });

    // Get mentor and student information
    let mentorName = null;
    let studentName = null;
    let mentorFirst = null;
    let studentFirst = null;
    if (userEngagements.length > 0) {
      const userUuids = userEngagements.map((ue) => ue.userUuid);

      // Get all users associated with this engagement
      const users = await prisma.users.findMany({
        where: {
          uuid: { in: userUuids },
        },
        select: {
          uuid: true,
          fullName: true,
          firstName: true,
          roles: true,
        },
      });

      // Find mentor and student
      const mentor = users.find((user) => user.roles.includes("mentor"));
      const student = users.find((user) => user.roles.includes("student"));

      if (mentor) {
        mentorName = mentor.fullName;
        mentorFirst =
          mentor.firstName || mentor.fullName?.split(" ")[0] || null;
      }
      if (student) {
        studentName = student.fullName;
        studentFirst =
          student.firstName || student.fullName?.split(" ")[0] || null;
      }
    }

    // Get the student profiles
    let studentProfile = null;
    if (userEngagements.length > 0) {
      const studentUuids = userEngagements.map((ue) => ue.userUuid);

      // Find users who are students (with "student" role)
      const students = await prisma.users.findMany({
        where: {
          uuid: { in: studentUuids },
          roles: { has: "student" },
        },
        select: { uuid: true },
      });

      if (students.length > 0) {
        // Get the most recent student profile history for the first student
        const studentUuid = students[0].uuid;

        const mostRecentProfileHistory =
          await prisma.student_profile_histories.findFirst({
            where: { userUuid: studentUuid },
            orderBy: { createdAt: "desc" },
            select: { rawDocumentText: true },
          });

        if (mostRecentProfileHistory) {
          studentProfile = {
            rawDocumentText: mostRecentProfileHistory.rawDocumentText,
          };
        }
      }
    }

    // Get learning plan history data if available
    let learningPlan = null;
    if (engagement.learningPlanUuid) {
      const mostRecentLearningPlanHistory =
        await prisma.learning_plan_histories.findFirst({
          where: { learningPlanUuid: engagement.learningPlanUuid },
          orderBy: { createdAt: "desc" },
          select: {
            learningGoal: true,
            learningGoals: true,
            weeklyRoadmap: true,
            createdAt: true,
          },
        });

      if (mostRecentLearningPlanHistory) {
        const formattedLearningPlanCreatedAt = format(
          new Date(mostRecentLearningPlanHistory.createdAt),
          "yyyy-MM-dd"
        );

        // Process weekly roadmap to remove "complete" keys
        const processedWeeklyRoadmap = Array.isArray(
          mostRecentLearningPlanHistory.weeklyRoadmap
        )
          ? mostRecentLearningPlanHistory.weeklyRoadmap.map((item) => {
              // Create a new object without the complete key
              if (item && typeof item === "object") {
                // Use type assertion with our defined interface
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { complete: _complete, ...restOfItem } =
                  item as WeeklyRoadmapItem;
                return restOfItem;
              }
              return item;
            })
          : mostRecentLearningPlanHistory.weeklyRoadmap;

        learningPlan = {
          learningGoal: mostRecentLearningPlanHistory.learningGoal,
          learningGoals: mostRecentLearningPlanHistory.learningGoals,
          weeklyRoadmap: processedWeeklyRoadmap,
          createdAt: formattedLearningPlanCreatedAt,
        };
      }
    }

    // Get completed calendar events count and dates
    const completedCalendarEvents = await prisma.calendar_events.findMany({
      where: {
        engagementUuid: uuid,
        status: "completed",
      },
      select: {
        uuid: true,
        start: true,
        completedAt: true,
      },
      orderBy: {
        start: "asc",
      },
    });

    // Get all calendar events for the engagement
    const allCalendarEvents = await prisma.calendar_events.findMany({
      where: {
        engagementUuid: uuid,
      },
      select: {
        uuid: true,
        title: true,
        start: true,
        end: true,
        status: true,
      },
      orderBy: {
        start: "asc",
      },
    });

    // Format calendar events for the response
    const calendarEvents = allCalendarEvents.map((event) => ({
      id: event.uuid,
      title: event.title,
      scheduledDate: format(new Date(event.start), "yyyy-MM-dd"),
      startTime: event.start.toISOString(),
      endTime: event.end.toISOString(),
      status: event.status,
    }));

    // Get future sessions (with status "accepted")
    const futureSessions = allCalendarEvents.filter(
      (event) => event.status === "accepted"
    );
    const futureSessionCount = futureSessions.length;
    const futureSessionDates = futureSessions.map((event) =>
      format(new Date(event.start), "yyyy-MM-dd")
    );

    const completedSessionsCount = completedCalendarEvents.length;

    // Get session notes for all completed sessions
    const sessionNotes = [];
    const sessionTranscripts = [];
    for (const event of completedCalendarEvents) {
      const sessionAsset = await prisma.session_assets.findUnique({
        where: { calendarEventUuid: event.uuid },
        select: {
          summary: true,
          diarizedTranscript: true,
        },
      });

      if (sessionAsset) {
        if (sessionAsset.summary) {
          const datePrefix = format(new Date(event.start), "yyyy-MM-dd");
          sessionNotes.push(`${datePrefix}: ${sessionAsset.summary}`);
        }

        if (
          sessionAsset.diarizedTranscript &&
          Array.isArray(sessionAsset.diarizedTranscript)
        ) {
          const datePrefix = format(new Date(event.start), "yyyy-MM-dd");
          const transcriptEntries = sessionAsset.diarizedTranscript.map(
            (entry) => {
              // Check if entry has the expected structure
              if (
                entry &&
                typeof entry === "object" &&
                "firstName" in entry &&
                "text" in entry
              ) {
                // Convert to unknown first before asserting the type
                return `${(entry as unknown as TranscriptEntry).firstName}: ${
                  (entry as unknown as TranscriptEntry).text
                }`;
              }
              return "Unknown: [Could not parse transcript entry]";
            }
          );
          sessionTranscripts.push({
            date: datePrefix,
            utterances: transcriptEntries,
          });
        }
      }
    }

    // Return the result with all requested fields
    return {
      uuid: engagement.uuid,
      title: engagement.title,
      mentorName,
      studentName,
      mentorFirst,
      studentFirst,
      status: engagement.status,
      contractType: engagement.contractType,
      description: engagement.description,
      createdAt: formattedCreatedAt,
      discipline: disciplineName,
      topic: topicName,
      consultCall,
      studentProfile,
      learningPlan,
      completedSessionsCount,
      futureSessionCount,
      futureSessionDates,
      sessionNotes,
      sessionTranscripts,
      calendarEvents,
    };
  } catch (error) {
    console.error("Error fetching engagement:", error);
    throw new Error("Failed to fetch engagement");
  }
}
