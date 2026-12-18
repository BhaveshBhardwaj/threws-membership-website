"use server";

import dbConnect from "@/lib/db";
import Publication from "@/models/Publication";
import "@/models/Member";
import type { ApiResponse } from "@/types";

export interface PublicPublicationItem {
  _id: string;
  title: string;
  abstract: string;
  publicationDate: string;
  type:
    | "research_paper"
    | "white_paper"
    | "conference_proceeding"
    | "student_project"
    | "featured_research";
  doi?: string | null;
  fileUrl?: string | null;
  externalUrl?: string | null;
  tags: string[];
  views: number;
  authors: Array<{
    _id: string;
    fullName: string;
    membershipId: string;
    institution?: string;
  }>;
}

export async function getPublicPublications(params?: {
  type?: string;
  tag?: string;
  search?: string;
}): Promise<ApiResponse<PublicPublicationItem[]>> {
  try {
    await dbConnect();

    const filter: Record<string, unknown> = { status: "published" };

    if (params?.type && params.type !== "all") {
      filter.type = params.type;
    }
    if (params?.tag) {
      filter.tags = params.tag;
    }
    if (params?.search?.trim()) {
      const q = params.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { abstract: { $regex: q, $options: "i" } },
        { doi: { $regex: q, $options: "i" } },
        { tags: { $regex: q, $options: "i" } },
      ];
    }

    const publications = await Publication.find(filter)
      .populate("authors", "fullName membershipId institution")
      .sort({ publicationDate: -1, createdAt: -1 })
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(publications)),
    };
  } catch (error) {
    console.error("getPublicPublications error:", error);
    return { success: false, error: "Failed to load publications" };
  }
}

export async function incrementPublicationView(publicationId: string): Promise<ApiResponse> {
  try {
    await dbConnect();
    await Publication.findByIdAndUpdate(publicationId, { $inc: { views: 1 } });
    return { success: true };
  } catch (error) {
    console.error("incrementPublicationView error:", error);
    return { success: false };
  }
}
