"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateSettlements, calculateTotal } from "@/lib/settlements";

interface Friend {
  id: number;
  name: string;
  email: string | null;
}

enum SplitType {
  EQUAL = "EQUAL",
  SHARE = "SHARE",
  ABSOLUTE = "ABSOLUTE",
}

interface ItemSplit {
  id: number;
  friendId: number;
  friend: Friend;
  splitType: SplitType;
  shareAmount?: number | null;
  absoluteAmount?: number | null;
}

interface Item {
  id: number;
  name: string;
  price: number;
  splits: ItemSplit[];
}

interface Receipt {
  id: number;
  imageUrl: string;
  items: Item[];
}

interface SessionParticipant {
  friend: Friend;
}

interface Session {
  id: number;
  payerName: string;
  participants: SessionParticipant[];
  receipts: Receipt[];
}

export default function SummaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const unwrappedParams = use(params);
  const [session, setSession] = useState<Session | null>(null);

  const fetchSession = useCallback(async () => {
    try {
      const response = await fetch(`/api/sessions/${unwrappedParams.id}`);
      if (response.ok) {
        const data = await response.json();
        setSession(data);
      }
    } catch (error) {
      console.error("Error fetching session:", error);
    }
  }, [unwrappedParams.id]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors flex items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  const allItems = session.receipts.flatMap((r) => r.items);
  const participants = session.participants.map((p) => p.friend);
  const settlements = calculateSettlements(
    allItems,
    participants,
    session.payerName
  );
  const total = calculateTotal(settlements);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* User Menu */}
          <div className="flex justify-end items-center gap-3 mb-4">
            <DarkModeToggle />
            <UserButton afterSignOutUrl="/sign-in" />
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-primary dark:text-primary-300">
                Settlement Summary
              </h1>
              <p className="text-gray-700 dark:text-gray-300">
                Session paid by: <span className="font-semibold text-dark dark:text-gray-200">{session.payerName}</span>
              </p>
            </div>
            <Link href={`/sessions/${unwrappedParams.id}`}>
              <Button variant="outline">Back to Session</Button>
            </Link>
          </div>

          {/* Total */}
          <Card className="mb-6 border-2 border-primary dark:border-primary-500">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-gray-600 dark:text-gray-400 mb-2">
                  Total Amount
                </p>
                <p className="text-5xl font-bold text-primary dark:text-primary-300">
                  ${total.toFixed(2)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Settlements */}
          <Card>
            <CardHeader>
              <CardTitle>Who Owes Whom</CardTitle>
            </CardHeader>
            <CardContent>
              {settlements.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No items have been assigned yet. Go back and assign friends to
                  items to see the settlement.
                </div>
              ) : (
                <div className="space-y-4">
                  {settlements.map((settlement, index) => (
                    <div
                      key={index}
                      className="p-4 bg-primary-50 dark:bg-gray-700 rounded-lg border-2 border-primary-200 dark:border-gray-600"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-lg font-semibold text-dark dark:text-gray-100">
                            {settlement.fromFriend.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            owes {settlement.toPayerName}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-3xl font-bold text-primary dark:text-primary-300">
                            ${settlement.amount.toFixed(2)}
                          </div>
                          <a
                            href={`https://venmo.com/?txn=pay&amount=${settlement.amount.toFixed(2)}&note=Split payment for ${settlement.toPayerName}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#008CFF] hover:bg-[#0074D9] text-white font-semibold rounded-lg transition-colors"
                          >
                            <span className="text-xl">💸</span>
                            <span className="text-sm">Pay with Venmo</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Item Breakdown */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Item Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allItems.map((item) => {
                  const splitType = item.splits[0]?.splitType || SplitType.EQUAL;
                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-secondary-50 dark:bg-gray-700 rounded-lg border border-secondary-200 dark:border-gray-600"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-dark dark:text-gray-100">
                            {item.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            ${item.price.toFixed(2)}
                            {item.splits.length > 0 && splitType === SplitType.EQUAL && (
                              <span>
                                {" "}
                                ÷ {item.splits.length} = $
                                {(item.price / item.splits.length).toFixed(2)}{" "}
                                each
                              </span>
                            )}
                            {splitType === SplitType.SHARE && (
                              <span className="text-xs ml-1">(Share-based split)</span>
                            )}
                            {splitType === SplitType.ABSOLUTE && (
                              <span className="text-xs ml-1">(Absolute amounts)</span>
                            )}
                          </p>
                        </div>
                      </div>
                      {item.splits.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {item.splits.map((split) => {
                            let amount = 0;
                            if (splitType === SplitType.EQUAL) {
                              amount = item.price / item.splits.length;
                            } else if (splitType === SplitType.SHARE) {
                              const totalShares = item.splits.reduce(
                                (sum, s) => sum + (s.shareAmount || 0),
                                0
                              );
                              amount = (item.price * (split.shareAmount || 0)) / totalShares;
                            } else if (splitType === SplitType.ABSOLUTE) {
                              amount = split.absoluteAmount || 0;
                            }

                            return (
                              <span
                                key={split.id}
                                className="text-xs bg-primary dark:bg-primary-600 text-white px-2 py-1 rounded"
                                title={`${split.friend.name}: $${amount.toFixed(2)}`}
                              >
                                {split.friend.name}
                                {splitType !== SplitType.EQUAL && ` ($${amount.toFixed(2)})`}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link href="/" className="flex-1">
              <Button variant="outline" className="w-full">
                Back to Home
              </Button>
            </Link>
            <Link href={`/sessions/${unwrappedParams.id}`} className="flex-1">
              <Button className="w-full">Continue Editing</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
