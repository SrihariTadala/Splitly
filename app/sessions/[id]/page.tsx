"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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
  storeName?: string | null;
  receiptDate?: string | null;
  paymentMethod?: string | null;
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

export default function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [itemSplitTypes, setItemSplitTypes] = useState<Record<number, SplitType>>({});
  const [customAmounts, setCustomAmounts] = useState<Record<string, number>>({});
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    setUploading(true);
    setUploadProgress({ current: 0, total: fileArray.length });

    try {
      // Get context from the most recent receipt in the session (if any)
      let previousReceiptContext: {
        storeName?: string | null;
        receiptDate?: string | null;
        paymentMethod?: string | null;
        items?: any[];
      } | null = null;

      if (session && session.receipts.length > 0) {
        // Get the last receipt in the session
        const lastReceipt = session.receipts[session.receipts.length - 1];
        previousReceiptContext = {
          storeName: lastReceipt.storeName,
          receiptDate: lastReceipt.receiptDate,
          paymentMethod: lastReceipt.paymentMethod,
          items: lastReceipt.items,
        };
      }

      // Process files sequentially
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadProgress({ current: i + 1, total: fileArray.length });

        // Upload the file
        const formData = new FormData();
        formData.append("file", file);
        formData.append("sessionId", unwrappedParams.id);

        const uploadResponse = await fetch("/api/receipts", {
          method: "POST",
          body: formData,
        });

        if (uploadResponse.ok) {
          const receipt = await uploadResponse.json();

          // Parse the receipt with context from previous receipt
          setParsing(true);
          const parseResponse = await fetch("/api/receipts/parse", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              receiptId: receipt.id,
              previousContext: previousReceiptContext,
            }),
          });

          if (parseResponse.ok) {
            const parseResult = await parseResponse.json();
            // Store metadata and items for next image context
            previousReceiptContext = {
              storeName: parseResult.metadata?.storeName,
              receiptDate: parseResult.metadata?.date,
              paymentMethod: parseResult.metadata?.paymentMethod,
              items: parseResult.items,
            };
          }
          setParsing(false);
        } else {
          console.error(`Failed to upload file ${i + 1}`);
        }
      }

      // Refresh session after all files are processed
      await fetchSession();

      // Reset file input
      e.target.value = "";
    } catch (error) {
      console.error("Error uploading receipts:", error);
      alert("Failed to upload receipts");
    } finally {
      setUploading(false);
      setParsing(false);
      setUploadProgress(null);
    }
  };

  const toggleFriendOnItem = async (itemId: number, friendId: number) => {
    const item = session?.receipts
      .flatMap((r) => r.items)
      .find((i) => i.id === itemId);
    const isAssigned = item?.splits.some((s) => s.friendId === friendId);

    try {
      if (isAssigned) {
        await fetch(`/api/items/${itemId}/splits`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ friendId }),
        });
      } else {
        const splitType = itemSplitTypes[itemId] || SplitType.EQUAL;
        const payload: {
          friendId: number;
          splitType: SplitType;
          shareAmount?: number;
          absoluteAmount?: number;
        } = {
          friendId,
          splitType,
        };

        // Add custom amounts based on split type
        if (splitType === SplitType.SHARE) {
          const key = `${itemId}-${friendId}`;
          payload.shareAmount = customAmounts[key] || 1;
        } else if (splitType === SplitType.ABSOLUTE) {
          const key = `${itemId}-${friendId}`;
          payload.absoluteAmount = customAmounts[key] || 0;
        }

        await fetch(`/api/items/${itemId}/splits`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      await fetchSession();
    } catch (error) {
      console.error("Error toggling friend:", error);
    }
  };

  const goToSummary = () => {
    router.push(`/sessions/${unwrappedParams.id}/summary`);
  };

  const deleteItem = async (itemId: number) => {
    if (!confirm("Are you sure you want to delete this item?")) {
      return;
    }

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        await fetchSession();
      } else {
        alert("Failed to delete item");
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Failed to delete item");
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors flex items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  const allItems = session.receipts.flatMap((r) => r.items);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* User Menu */}
          <div className="flex justify-end items-center gap-3 mb-4">
            <DarkModeToggle />
            <UserButton afterSignOutUrl="/sign-in" />
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-primary dark:text-primary-300">
                Splitting Session
              </h1>
              <p className="text-gray-700 dark:text-gray-300">
                Paid by: <span className="font-semibold text-dark dark:text-gray-200">{session.payerName}</span>
              </p>
            </div>
            <div className="flex gap-2">
              {allItems.length > 0 && (
                <Button onClick={goToSummary} variant="default">
                  View Summary
                </Button>
              )}
              <Link href="/">
                <Button variant="outline">Back to Home</Button>
              </Link>
            </div>
          </div>

          {/* Participants */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Session Participants</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {session.participants.map((p) => (
                  <Badge key={p.friend.id} variant="secondary">
                    {p.friend.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Upload Receipt */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Upload Receipt(s)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={handleFileUpload}
                    disabled={uploading || parsing}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  You can select multiple images at once. They will be processed sequentially for consistency.
                </p>
                {uploadProgress && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 dark:text-gray-300">
                        {parsing ? "Parsing" : "Uploading"} {uploadProgress.current} of {uploadProgress.total}
                      </span>
                      <span className="text-primary dark:text-primary-300 font-semibold">
                        {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-primary dark:bg-primary-400 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Uploaded Receipts */}
          {session.receipts.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Uploaded Receipts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {session.receipts.map((receipt) => (
                    <div key={receipt.id} className="border-2 border-primary-200 dark:border-gray-600 rounded-lg p-3 bg-white dark:bg-gray-800">
                      <img
                        src={receipt.imageUrl}
                        alt="Receipt"
                        className="w-full h-32 object-cover rounded-lg border border-gray-300 dark:border-gray-600 mb-2"
                      />

                      {/* Receipt Metadata */}
                      <div className="space-y-1 mb-2 text-xs">
                        {receipt.storeName && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">🏪</span>
                            <span className="text-gray-800 dark:text-gray-200 font-medium">{receipt.storeName}</span>
                          </div>
                        )}
                        {receipt.receiptDate && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">📅</span>
                            <span className="text-gray-600 dark:text-gray-400">
                              {new Date(receipt.receiptDate).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        )}
                        {receipt.paymentMethod && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">💳</span>
                            <span className="text-gray-600 dark:text-gray-400">{receipt.paymentMethod}</span>
                          </div>
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant="default"
                        className="w-full"
                        onClick={() => setViewingImage(receipt.imageUrl)}
                      >
                        View Receipt
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Items List */}
          {allItems.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Items to Split</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {allItems.map((item) => {
                    const currentSplitType = itemSplitTypes[item.id] || SplitType.EQUAL;
                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-primary-50 dark:bg-gray-700 border-2 border-primary-200 dark:border-gray-600 rounded-lg relative group"
                      >
                        {/* Delete button */}
                        <button
                          onClick={() => deleteItem(item.id)}
                          className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete item"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-2">
                          <div>
                            <h3 className="font-semibold text-dark dark:text-gray-100">
                              {item.name}
                            </h3>
                            <p className="text-lg text-primary dark:text-primary-300 font-bold">
                              ${item.price.toFixed(2)}
                            </p>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 font-medium pr-8">
                            {item.splits.length > 0 ? (
                              <span>
                                Split between {item.splits.length} friend
                                {item.splits.length !== 1 ? "s" : ""}
                              </span>
                            ) : (
                              <span>Not assigned yet</span>
                            )}
                          </div>
                        </div>

                        {/* Split Type Selector */}
                        <div className="mb-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Split Type:
                              </label>
                              <select
                                value={currentSplitType}
                                onChange={(e) => {
                                  setItemSplitTypes({
                                    ...itemSplitTypes,
                                    [item.id]: e.target.value as SplitType,
                                  });
                                }}
                                className="w-full sm:w-auto px-3 py-2 border-2 border-primary-200 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-dark dark:text-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                              >
                                <option value={SplitType.EQUAL}>Equal Split</option>
                                <option value={SplitType.SHARE}>Share-Based</option>
                                <option value={SplitType.ABSOLUTE}>Absolute Amount</option>
                              </select>
                            </div>

                            {/* Show remaining amount for ABSOLUTE split type */}
                            {currentSplitType === SplitType.ABSOLUTE && (() => {
                              // Calculate using both database values and local state
                              const totalAssigned = session.participants.reduce((sum, p) => {
                                const split = item.splits.find((s) => s.friendId === p.friend.id);
                                if (split) {
                                  const key = `${item.id}-${p.friend.id}`;
                                  const amount = customAmounts[key] !== undefined
                                    ? customAmounts[key]
                                    : (split.absoluteAmount || 0);
                                  return sum + amount;
                                }
                                return sum;
                              }, 0);

                              const remaining = item.price - totalAssigned;
                              const isOverAssigned = remaining < -0.01;
                              const isFullyAssigned = Math.abs(remaining) < 0.01;

                              return (
                                <div className={`text-sm font-semibold ${
                                  isOverAssigned
                                    ? 'text-red-600 dark:text-red-400'
                                    : isFullyAssigned
                                    ? 'text-green-600 dark:text-green-400'
                                    : 'text-orange-600 dark:text-orange-400'
                                }`}>
                                  {isOverAssigned && `⚠️ Over-assigned by $${Math.abs(remaining).toFixed(2)}`}
                                  {isFullyAssigned && `✓ Fully assigned ($${item.price.toFixed(2)})`}
                                  {!isOverAssigned && !isFullyAssigned && `Remaining: $${remaining.toFixed(2)} of $${item.price.toFixed(2)}`}
                                </div>
                              );
                            })()}

                            {/* Show total shares for SHARE split type */}
                            {currentSplitType === SplitType.SHARE && (() => {
                              // Calculate using both database values and local state
                              const totalShares = session.participants.reduce((sum, p) => {
                                const split = item.splits.find((s) => s.friendId === p.friend.id);
                                if (split) {
                                  const key = `${item.id}-${p.friend.id}`;
                                  const shares = customAmounts[key] !== undefined
                                    ? customAmounts[key]
                                    : (split.shareAmount || 0);
                                  return sum + shares;
                                }
                                return sum;
                              }, 0);

                              return (
                                <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                                  {totalShares > 0 ? (
                                    `Total: ${totalShares} shares ($${(item.price / totalShares).toFixed(2)}/share)`
                                  ) : (
                                    'No shares assigned yet'
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Friend Tags with Custom Amounts */}
                        <div className="space-y-2">
                          {session.participants.map((p) => {
                            const isAssigned = item.splits.some(
                              (s) => s.friendId === p.friend.id
                            );
                            const key = `${item.id}-${p.friend.id}`;
                            const split = item.splits.find((s) => s.friendId === p.friend.id);

                            // Calculate dollar amount for share-based
                            let calculatedAmount = 0;
                            if (isAssigned && currentSplitType === SplitType.SHARE) {
                              const totalShares = session.participants.reduce((sum, participant) => {
                                const s = item.splits.find((sp) => sp.friendId === participant.friend.id);
                                if (s) {
                                  const k = `${item.id}-${participant.friend.id}`;
                                  return sum + (customAmounts[k] !== undefined ? customAmounts[k] : (s.shareAmount || 0));
                                }
                                return sum;
                              }, 0);
                              const shares = customAmounts[key] !== undefined ? customAmounts[key] : (split?.shareAmount || 0);
                              if (totalShares > 0) {
                                calculatedAmount = (item.price * shares) / totalShares;
                              }
                            }

                            return (
                              <div key={p.friend.id} className="flex items-center gap-3">
                                <Badge
                                  variant={isAssigned ? "default" : "outline"}
                                  className="cursor-pointer hover:opacity-80 text-sm min-w-[100px]"
                                  onClick={() =>
                                    toggleFriendOnItem(item.id, p.friend.id)
                                  }
                                >
                                  {p.friend.name}
                                  {isAssigned && " ✕"}
                                </Badge>

                                {/* Show input for SHARE type */}
                                {isAssigned && currentSplitType === SplitType.SHARE && (
                                  <>
                                    <input
                                      type="number"
                                      min="0"
                                      step="1"
                                      placeholder="Shares"
                                      value={split?.shareAmount ?? customAmounts[key] ?? 1}
                                      onChange={(e) => {
                                        setCustomAmounts({
                                          ...customAmounts,
                                          [key]: parseFloat(e.target.value) || 0,
                                        });
                                      }}
                                      className="w-24 px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-dark dark:text-gray-200 text-sm"
                                    />
                                    <span className="text-sm text-gray-600 dark:text-gray-400">
                                      shares = <span className="font-semibold text-primary dark:text-primary-300">${calculatedAmount.toFixed(2)}</span>
                                    </span>
                                  </>
                                )}

                                {/* Show input for ABSOLUTE type */}
                                {isAssigned && currentSplitType === SplitType.ABSOLUTE && (
                                  <>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">$</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      placeholder="0.00"
                                      value={split?.absoluteAmount ?? customAmounts[key] ?? 0}
                                      onChange={(e) => {
                                        setCustomAmounts({
                                          ...customAmounts,
                                          [key]: parseFloat(e.target.value) || 0,
                                        });
                                      }}
                                      className="w-28 px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-dark dark:text-gray-200 text-sm"
                                    />
                                  </>
                                )}

                                {/* Show calculated amount for EQUAL split */}
                                {isAssigned && currentSplitType === SplitType.EQUAL && (
                                  <span className="text-sm text-gray-600 dark:text-gray-400">
                                    ${(item.price / item.splits.length).toFixed(2)}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-500">
                  No receipts uploaded yet. Upload your first receipt to get
                  started!
                </p>
              </CardContent>
            </Card>
          )}

          {/* Bottom Summary Button */}
          {allItems.length > 0 && (
            <div className="mt-6 flex justify-center">
              <Button onClick={goToSummary} variant="default" size="lg">
                View Summary
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setViewingImage(null)}
        >
          <div className="max-w-4xl max-h-full relative">
            <Button
              variant="outline"
              className="absolute top-4 right-4 z-10"
              onClick={() => setViewingImage(null)}
            >
              Close
            </Button>
            <img
              src={viewingImage}
              alt="Receipt"
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
