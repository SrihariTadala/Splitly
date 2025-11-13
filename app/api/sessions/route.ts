import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// GET all sessions for current user
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await prisma.session.findMany({
      where: { userId },
      include: {
        participants: {
          include: {
            friend: true,
          },
        },
        receipts: {
          include: {
            items: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Error fetching sessions:", error);
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}

// POST create a new session
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { payerName, friendIds } = body;

    if (!payerName || payerName.trim() === "") {
      return NextResponse.json(
        { error: "Payer name is required" },
        { status: 400 }
      );
    }

    if (!friendIds || !Array.isArray(friendIds) || friendIds.length === 0) {
      return NextResponse.json(
        { error: "At least one friend must be selected" },
        { status: 400 }
      );
    }

    const session = await prisma.session.create({
      data: {
        userId,
        payerName: payerName.trim(),
        participants: {
          create: friendIds.map((friendId: number) => ({
            friendId,
          })),
        },
      },
      include: {
        participants: {
          include: {
            friend: true,
          },
        },
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json(
      { error: "Failed to create session" },
      { status: 500 }
    );
  }
}
