import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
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

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all sessions with their receipts and items
    const sessions = await prisma.session.findMany({
      where: { userId },
      include: {
        receipts: {
          include: {
            items: true,
          },
        },
      },
    });

    // Extract all items
    const allItems = sessions.flatMap((session) =>
      session.receipts.flatMap((receipt) =>
        receipt.items.map((item) => ({
          name: item.name,
          price: item.price,
          date: receipt.createdAt,
        }))
      )
    );

    if (allItems.length === 0) {
      return NextResponse.json({
        categories: [],
        summary: "No spending data available yet. Upload some receipts to get started!",
        totalSpent: 0,
      });
    }

    // Calculate total
    const totalSpent = allItems.reduce((sum, item) => sum + item.price, 0);

    // Use GPT to categorize and analyze
    const prompt = `Analyze the following purchase items and provide a spending analysis:

Items:
${allItems.map((item) => `- ${item.name}: $${item.price.toFixed(2)}`).join("\n")}

Total spent: $${totalSpent.toFixed(2)}

Please provide:
1. Categorize each item into categories like: Food & Dining, Transportation, Shopping, Entertainment, Health & Wellness, Utilities, Groceries, etc.
2. Calculate the total and percentage for each category
3. Write a 2-3 paragraph summary analyzing spending patterns, highlighting top categories, and providing insights

Return your response in this exact JSON format (no markdown, no code blocks):
{
  "categories": [
    {
      "name": "Category Name",
      "total": 123.45,
      "percentage": 25.5,
      "items": ["item1", "item2"]
    }
  ],
  "summary": "Your 2-3 paragraph analysis here",
  "topCategory": "Category Name",
  "insights": ["insight 1", "insight 2", "insight 3"]
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content:
            "You are a financial analyst helping users understand their spending patterns. Return only valid JSON, no markdown formatting.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
    });

    // Log API cost
    if (completion.usage) {
      const cost = calculateCost(
        completion.usage.prompt_tokens,
        completion.usage.completion_tokens,
        "gpt-4o"
      );
      console.log("🤖 OpenAI API Cost (Spending Analysis):");
      console.log(`   Model: gpt-4o`);
      console.log(`   Input tokens: ${cost.inputTokens.toLocaleString()} ($${cost.inputCost.toFixed(6)})`);
      console.log(`   Output tokens: ${cost.outputTokens.toLocaleString()} ($${cost.outputCost.toFixed(6)})`);
      console.log(`   Total tokens: ${cost.totalTokens.toLocaleString()}`);
      console.log(`   💰 Total cost: $${cost.totalCost.toFixed(6)}`);
    }

    const analysis = JSON.parse(
      completion.choices[0].message.content || "{}"
    );

    return NextResponse.json({
      ...analysis,
      totalSpent,
      itemCount: allItems.length,
    });
  } catch (error) {
    console.error("Error analyzing spending:", error);
    return NextResponse.json(
      { error: "Failed to analyze spending" },
      { status: 500 }
    );
  }
}
