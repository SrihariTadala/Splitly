import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// Initialize user in database and auto-add to friends list
export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if user already exists
    let user = await prisma.user.findUnique({
      where: { id: userId },
      include: { friends: true },
    });

    if (!user) {
      // Create user and automatically add them to their own friends list
      user = await prisma.user.create({
        data: {
          id: userId,
          email: clerkUser.emailAddresses[0]?.emailAddress || "",
          name: clerkUser.firstName
            ? `${clerkUser.firstName} ${clerkUser.lastName || ""}`.trim()
            : clerkUser.username || "Me",
          friends: {
            create: {
              name: clerkUser.firstName
                ? `${clerkUser.firstName} ${clerkUser.lastName || ""}`.trim()
                : clerkUser.username || "Me",
              email: clerkUser.emailAddresses[0]?.emailAddress || null,
              isSelf: true,
            },
          },
        },
        include: { friends: true },
      });
    } else if (user.friends.length === 0 || !user.friends.some((f) => f.isSelf)) {
      // If user exists but doesn't have a self-friend, add it
      await prisma.friend.create({
        data: {
          userId: userId,
          name: user.name || "Me",
          email: user.email,
          isSelf: true,
        },
      });
    }

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("Error initializing user:", error);
    return NextResponse.json(
      { error: "Failed to initialize user" },
      { status: 500 }
    );
  }
}
