import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

// Calculate OpenAI API cost
function calculateCost(inputTokens: number, outputTokens: number, model: string) {
  // GPT-4o pricing (per 1M tokens)
  const INPUT_COST_PER_1M = 2.50;
  const OUTPUT_COST_PER_1M = 10.00;

  const inputCost = (inputTokens / 1_000_000) * INPUT_COST_PER_1M;
  const outputCost = (outputTokens / 1_000_000) * OUTPUT_COST_PER_1M;
  const totalCost = inputCost + outputCost;

  return {
    inputCost,
    outputCost,
    totalCost,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
  };
}

export async function POST(request: NextRequest) {
  try {
    const { receiptId, previousContext } = await request.json();

    if (!receiptId) {
      return NextResponse.json(
        { error: "Receipt ID is required" },
        { status: 400 }
      );
    }

    // Get receipt from database
    const receipt = await prisma.receipt.findUnique({
      where: { id: parseInt(receiptId) },
      include: { session: true },
    });

    if (!receipt) {
      return NextResponse.json(
        { error: "Receipt not found" },
        { status: 404 }
      );
    }

    // Fetch the file from URL
    const imageResponse = await fetch(receipt.imageUrl);
    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
    const base64Image = imageBuffer.toString("base64");

    // Determine mime type
    const ext = receipt.imageUrl.split(".").pop()?.toLowerCase();
    let mimeType = "image/jpeg";
    if (ext === "png") mimeType = "image/png";
    else if (ext === "webp") mimeType = "image/webp";
    else if (ext === "pdf") mimeType = "application/pdf";

    // Build context string if previous receipt exists
    let contextString = "";
    if (previousContext) {
      contextString = `\n\nIMPORTANT - CONTEXT FROM PREVIOUS RECEIPT IMAGE:
This image is part of a multi-image receipt sequence. The previous image had:
- Store Name: ${previousContext.storeName || "Unknown"}
- Date: ${previousContext.receiptDate || "Unknown"}
- Payment Method: ${previousContext.paymentMethod || "Unknown"}
${previousContext.items && previousContext.items.length > 0
  ? `- Last items from previous image: ${previousContext.items.slice(-3).map((i: any) => i.name).join(", ")}`
  : ""}

Please maintain consistency with this information. If this image is a continuation of the same receipt:
- Use the SAME store name, date, and payment method
- Continue extracting items (this may be the middle or end of the receipt)
- If you see duplicate items from the previous image, include them again (don't skip)

If this appears to be a DIFFERENT receipt entirely, extract fresh metadata.`;
    }

    // Use OpenAI GPT-4o Vision to parse the receipt
    const prompt = `You are a receipt parser. Extract all items and their prices from this receipt image, along with metadata.
Return ONLY a valid JSON object with no additional text, markdown formatting, or code blocks. The format must be exactly:
{
  "items": [{"name": "item name", "price": 12.34}, {"name": "another item", "price": 5.67}],
  "metadata": {
    "storeName": "Store Name",
    "date": "2024-01-15",
    "time": "14:30",
    "paymentMethod": "Credit Card"
  }
}

Rules:
- Each item must have a "name" (string) and "price" (number)
- Prices should be numeric values without currency symbols
- Include tax as a separate item if visible
- Include individual items that were purchased
- For metadata:
  - storeName: Extract the merchant/store name
  - date: Extract date in YYYY-MM-DD format
  - time: Extract time in HH:MM format (24-hour)
  - paymentMethod: Extract payment method (e.g., "Credit Card", "Cash", "Debit Card", etc.)
- If any metadata field cannot be determined, use null
- Return {"items": [], "metadata": {}} if no data can be extracted${contextString}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 1000,
    });

    // Log API cost
    if (response.usage) {
      const cost = calculateCost(
        response.usage.prompt_tokens,
        response.usage.completion_tokens,
        "gpt-4o"
      );
      console.log("🤖 OpenAI API Cost (Receipt Parsing):");
      console.log(`   Model: gpt-4o`);
      console.log(`   Input tokens: ${cost.inputTokens.toLocaleString()} ($${cost.inputCost.toFixed(6)})`);
      console.log(`   Output tokens: ${cost.outputTokens.toLocaleString()} ($${cost.outputCost.toFixed(6)})`);
      console.log(`   Total tokens: ${cost.totalTokens.toLocaleString()}`);
      console.log(`   💰 Total cost: $${cost.totalCost.toFixed(6)}`);
    }

    const responseText = response.choices[0]?.message?.content?.trim() || '{"items": [], "metadata": {}}';

    // Parse the JSON response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(responseText);
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", responseText);
      return NextResponse.json(
        { error: "Failed to parse receipt. Please try again." },
        { status: 500 }
      );
    }

    const items = parsedResponse.items || [];
    const metadata = parsedResponse.metadata || {};

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { error: "Invalid response format from AI" },
        { status: 500 }
      );
    }

    // Get all participants from the session
    const sessionParticipants = await prisma.sessionParticipant.findMany({
      where: { sessionId: receipt.sessionId },
      select: { friendId: true },
    });

    // Create items in database and auto-assign all participants
    const createdItems = await Promise.all(
      items.map(async (item: { name: string; price: number }) => {
        const newItem = await prisma.item.create({
          data: {
            receiptId: receipt.id,
            name: item.name,
            price: parseFloat(item.price.toString()),
            splits: {
              create: sessionParticipants.map((p) => ({
                friendId: p.friendId,
              })),
            },
          },
          include: {
            splits: {
              include: {
                friend: true,
              },
            },
          },
        });
        return newItem;
      })
    );

    // Update receipt with parsed data and metadata
    await prisma.receipt.update({
      where: { id: receipt.id },
      data: {
        parsedData: JSON.stringify(items),
        storeName: metadata.storeName || null,
        receiptDate: metadata.date && metadata.time
          ? new Date(`${metadata.date}T${metadata.time}:00`)
          : metadata.date
          ? new Date(`${metadata.date}T00:00:00`)
          : null,
        paymentMethod: metadata.paymentMethod || null,
      },
    });

    return NextResponse.json({
      items: createdItems,
      metadata: {
        storeName: metadata.storeName,
        date: metadata.date,
        time: metadata.time,
        paymentMethod: metadata.paymentMethod,
      },
    });
  } catch (error) {
    console.error("Error parsing receipt:", error);
    return NextResponse.json(
      { error: "Failed to parse receipt" },
      { status: 500 }
    );
  }
}
