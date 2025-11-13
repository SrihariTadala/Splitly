import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST add a friend to an item split
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { friendId, splitType, shareAmount, absoluteAmount } = await request.json();

    if (!friendId) {
      return NextResponse.json(
        { error: "Friend ID is required" },
        { status: 400 }
      );
    }

    // Check if split already exists
    const existing = await prisma.itemSplit.findFirst({
      where: {
        itemId: parseInt(id),
        friendId: parseInt(friendId),
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Friend already added to this item" },
        { status: 400 }
      );
    }

    const split = await prisma.itemSplit.create({
      data: {
        itemId: parseInt(id),
        friendId: parseInt(friendId),
        splitType: splitType || "EQUAL",
        shareAmount: shareAmount ? parseFloat(shareAmount) : null,
        absoluteAmount: absoluteAmount ? parseFloat(absoluteAmount) : null,
      },
      include: {
        friend: true,
      },
    });

    return NextResponse.json(split, { status: 201 });
  } catch (error) {
    console.error("Error adding split:", error);
    return NextResponse.json(
      { error: "Failed to add friend to item" },
      { status: 500 }
    );
  }
}

// DELETE remove a friend from an item split
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { friendId } = await request.json();

    if (!friendId) {
      return NextResponse.json(
        { error: "Friend ID is required" },
        { status: 400 }
      );
    }

    const split = await prisma.itemSplit.findFirst({
      where: {
        itemId: parseInt(id),
        friendId: parseInt(friendId),
      },
    });

    if (!split) {
      return NextResponse.json({ error: "Split not found" }, { status: 404 });
    }

    await prisma.itemSplit.delete({
      where: { id: split.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing split:", error);
    return NextResponse.json(
      { error: "Failed to remove friend from item" },
      { status: 500 }
    );
  }
}
