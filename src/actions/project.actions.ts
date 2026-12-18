"use server";

import dbConnect from "@/lib/db";
import Project from "@/models/Project";
import Member from "@/models/Member";
import { auth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import type { ApiResponse } from "@/types";

export interface PublicProjectItem {
  _id: string;
  title: string;
  description: string;
  seekingCollaborators: boolean;
  requiredSkills: string[];
  fundingStatus: "funded" | "seeking_funding" | "not_applicable";
  status: "active" | "completed" | "on_hold";
  startDate: string;
  leadResearcher?: {
    _id: string;
    fullName: string;
    membershipId: string;
    institution: string;
    designation: string;
  } | null;
  collaborators?: Array<{
    _id: string;
    fullName: string;
    membershipId: string;
  }>;
}

export async function getPublicResearchProjects(params?: {
  seekingCollaborators?: boolean;
  fundingStatus?: string;
  search?: string;
}): Promise<ApiResponse<PublicProjectItem[]>> {
  try {
    await dbConnect();

    const filter: Record<string, unknown> = {
      leadResearcher: { $ne: null },
    };

    if (params?.seekingCollaborators) {
      filter.seekingCollaborators = true;
    }
    if (params?.fundingStatus && params.fundingStatus !== "all") {
      filter.fundingStatus = params.fundingStatus;
    }
    if (params?.search?.trim()) {
      const q = params.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { requiredSkills: { $regex: q, $options: "i" } },
      ];
    }

    const projects = await Project.find(filter)
      .populate("leadResearcher", "fullName membershipId institution designation")
      .populate("collaborators", "fullName membershipId")
      .sort({ createdAt: -1 })
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(projects)),
    };
  } catch (error) {
    console.error("getPublicResearchProjects error:", error);
    return { success: false, error: "Failed to load research projects" };
  }
}

export async function getMyResearchProjects(): Promise<ApiResponse<PublicProjectItem[]>> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { success: false, error: "Unauthorized" };
    }

    await dbConnect();
    const member = await Member.findOne({ email: session.user.email.toLowerCase(), status: "active" }).lean();
    if (!member) {
      return { success: true, data: [] };
    }

    const projects = await Project.find({ leadResearcher: member._id })
      .populate("leadResearcher", "fullName membershipId institution designation")
      .populate("collaborators", "fullName membershipId")
      .sort({ createdAt: -1 })
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(projects)),
    };
  } catch (error) {
    console.error("getMyResearchProjects error:", error);
    return { success: false, error: "Failed to load your projects" };
  }
}

export async function createMemberProject(input: {
  title: string;
  description: string;
  seekingCollaborators: boolean;
  requiredSkills: string[];
  fundingStatus: "funded" | "seeking_funding" | "not_applicable";
  startDate: string;
}): Promise<ApiResponse<PublicProjectItem>> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { success: false, error: "Please sign in to create a research project." };
    }

    const title = input.title.trim();
    const description = input.description.trim();
    if (!title || !description) {
      return { success: false, error: "Title and description are required." };
    }

    await dbConnect();
    const member = await Member.findOne({ email: session.user.email.toLowerCase(), status: "active" });
    if (!member) {
      return { success: false, error: "Only active members can publish research projects." };
    }

    const created = await Project.create({
      title,
      description,
      leadResearcher: member._id,
      collaborators: [],
      seekingCollaborators: Boolean(input.seekingCollaborators),
      requiredSkills: input.requiredSkills.map((s) => s.trim()).filter(Boolean),
      fundingStatus: input.fundingStatus,
      status: "active",
      startDate: input.startDate ? new Date(input.startDate) : new Date(),
    });

    const populated = await Project.findById(created._id)
      .populate("leadResearcher", "fullName membershipId institution designation")
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(populated)),
      message: "Research project published to the directory.",
    };
  } catch (error) {
    console.error("createMemberProject error:", error);
    return { success: false, error: "Failed to create research project." };
  }
}

export async function requestProjectCollaboration(
  projectId: string,
  message: string
): Promise<ApiResponse> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { success: false, error: "Please sign in to express collaboration interest." };
    }

    const cleanMessage = message.trim();
    if (cleanMessage.length < 10) {
      return { success: false, error: "Please include a brief note (at least 10 characters) about how you can contribute." };
    }

    await dbConnect();

    const requester = await Member.findOne({
      email: session.user.email.toLowerCase(),
      status: "active",
    }).lean();

    if (!requester) {
      return { success: false, error: "Only active members can request project collaboration." };
    }

    const project = await Project.findById(projectId)
      .populate("leadResearcher", "fullName email membershipId")
      .lean();

    if (!project || !project.leadResearcher) {
      return { success: false, error: "Project or lead researcher not found." };
    }

    const lead = project.leadResearcher as unknown as {
      fullName: string;
      email: string;
      membershipId: string;
    };

    try {
      await sendEmail({
        to: lead.email,
        replyTo: requester.email,
        fromOrgAdmin: true,
        subject: `Collaboration Inquiry: ${project.title}`,
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
            <h2>New Research Collaboration Interest</h2>
            <p>Hello ${lead.fullName},</p>
            <p><strong>${requester.fullName}</strong> (${requester.membershipId}, ${requester.designation} at ${requester.institution}) expressed interest in collaborating on your project <strong>${project.title}</strong>.</p>
            <blockquote style="border-left: 3px solid #1e3a5f; padding-left: 12px; color: #334155;">
              ${cleanMessage.replace(/\n/g, "<br/>")}
            </blockquote>
            <p>You can reply directly to this email to reach ${requester.fullName} at ${requester.email}.</p>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error("Failed to send collaboration email:", emailErr);
      return {
        success: false,
        error: "Could not deliver email notification right now. Please try again later.",
      };
    }

    return {
      success: true,
      message: `Collaboration inquiry sent to ${lead.fullName}.`,
    };
  } catch (error) {
    console.error("requestProjectCollaboration error:", error);
    return { success: false, error: "Failed to send collaboration inquiry." };
  }
}
