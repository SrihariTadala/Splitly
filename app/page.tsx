"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";

interface Session {
  id: number;
  payerName: string;
  createdAt: string;
  participants: { friend: { name: string } }[];
  receipts: {
    items: unknown[];
    storeName?: string | null;
    receiptDate?: string | null;
    paymentMethod?: string | null;
  }[];
}

export default function Home() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    initializeUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initializeUser = async () => {
    try {
      // Initialize user (creates user in DB and adds to friends list)
      await fetch("/api/user/init", { method: "POST" });
      // Then fetch sessions
      await fetchSessions();
    } catch (error) {
      console.error("Error initializing user:", error);
      setLoading(false);
    }
  };

  const fetchSessions = async () => {
    try {
      const response = await fetch("/api/sessions");
      if (response.ok) {
        const data = await response.json();
        // Ensure data is an array before setting
        if (Array.isArray(data)) {
          setSessions(data);
        } else {
          console.error("Sessions API returned non-array:", data);
          setSessions([]);
        }
      }
    } catch (error) {
      console.error("Error fetching sessions:", error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteSession = async (sessionId: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this session? This cannot be undone.")) {
      return;
    }

    setDeleting(sessionId);
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Remove session from state
        setSessions(sessions.filter((s) => s.id !== sessionId));
      } else {
        alert("Failed to delete session");
      }
    } catch (error) {
      console.error("Error deleting session:", error);
      alert("Failed to delete session");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {/* User Menu */}
          <div className="flex justify-end items-center gap-3 mb-4">
            <DarkModeToggle />
            <UserButton afterSignOutUrl="/sign-in" />
          </div>

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-primary dark:text-primary-300 mb-4">
              EasySplit
            </h1>
            <p className="text-xl text-dark dark:text-gray-200">
              AI-Powered Receipt Splitting Made Simple
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Link
              href="/sessions/new"
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 hover:shadow-xl transition-all border-2 border-primary-100 hover:border-primary dark:border-gray-700 dark:hover:border-primary-400"
            >
              <div className="text-4xl mb-4">📸</div>
              <h2 className="text-2xl font-semibold mb-2 text-primary dark:text-primary-300">
                New Session
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Start a new receipt splitting session with friends
              </p>
            </Link>

            <Link
              href="/friends"
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 hover:shadow-xl transition-all border-2 border-secondary-200 hover:border-secondary dark:border-gray-700 dark:hover:border-secondary-600"
            >
              <div className="text-4xl mb-4">👥</div>
              <h2 className="text-2xl font-semibold mb-2 text-secondary-700 dark:text-secondary-400">
                Manage Friends
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Add, edit, or remove friends from your list
              </p>
            </Link>

            <Link
              href="/spending"
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 hover:shadow-xl transition-all border-2 border-accent/30 hover:border-accent dark:border-gray-700 dark:hover:border-accent"
            >
              <div className="text-4xl mb-4">📊</div>
              <h2 className="text-2xl font-semibold mb-2 text-accent dark:text-accent">
                Spending Analysis
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                AI-powered insights into your spending habits
              </p>
            </Link>
          </div>

          {/* Recent Sessions Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 border-2 border-primary-100 dark:border-gray-700">
            <h2 className="text-2xl font-semibold mb-4 text-primary dark:text-primary-300">
              Recent Sessions
            </h2>
            {loading ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                Loading...
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                No sessions yet. Create your first session to get started!
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.slice(0, 5).map((session) => {
                  // Get the first receipt with metadata
                  const receiptWithMetadata = session.receipts.find(
                    (r) => r.storeName || r.receiptDate || r.paymentMethod
                  );

                  return (
                    <div key={session.id} className="relative group">
                      <Link
                        href={`/sessions/${session.id}`}
                        className="block p-4 bg-primary-50 dark:bg-gray-700 rounded-lg hover:bg-primary-100 dark:hover:bg-gray-600 transition-colors border border-primary-200 dark:border-gray-600"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="flex-1 pr-8">
                            <p className="font-semibold text-dark dark:text-gray-100">
                              Paid by {session.payerName}
                            </p>

                            {/* Receipt metadata if available */}
                            {receiptWithMetadata && (
                              <div className="flex flex-wrap gap-2 mt-1 text-xs">
                                {receiptWithMetadata.storeName && (
                                  <span className="text-gray-700 dark:text-gray-300">
                                    🏪 {receiptWithMetadata.storeName}
                                  </span>
                                )}
                                {receiptWithMetadata.receiptDate && (
                                  <span className="text-gray-600 dark:text-gray-400">
                                    📅 {new Date(receiptWithMetadata.receiptDate).toLocaleDateString()}
                                  </span>
                                )}
                                {receiptWithMetadata.paymentMethod && (
                                  <span className="text-gray-600 dark:text-gray-400">
                                    💳 {receiptWithMetadata.paymentMethod}
                                  </span>
                                )}
                              </div>
                            )}

                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {session.participants.length} participant
                              {session.participants.length !== 1 ? "s" : ""} •{" "}
                              {session.receipts.reduce(
                                (sum, r) => sum + r.items.length,
                                0
                              )}{" "}
                              item
                              {session.receipts.reduce(
                                (sum, r) => sum + r.items.length,
                                0
                              ) !== 1
                                ? "s"
                                : ""}
                            </p>
                          </div>
                          <div className="text-sm text-primary dark:text-primary-300 font-medium">
                            {new Date(session.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </Link>

                      {/* Delete button */}
                      <button
                        onClick={(e) => deleteSession(session.id, e)}
                        disabled={deleting === session.id}
                        className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                        title="Delete session"
                      >
                        {deleting === session.id ? (
                          <span className="text-xs">...</span>
                        ) : (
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
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Features */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg border-2 border-accent/30 dark:border-accent/50">
              <div className="text-3xl mb-2">🤖</div>
              <h3 className="font-semibold text-dark dark:text-gray-100 mb-1">
                AI-Powered
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                OpenAI GPT-4o automatically extracts items and prices
              </p>
            </div>
            <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg border-2 border-primary-200 dark:border-primary-500">
              <div className="text-3xl mb-2">📱</div>
              <h3 className="font-semibold text-dark dark:text-gray-100 mb-1">
                Mobile Friendly
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Works seamlessly on all devices
              </p>
            </div>
            <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg border-2 border-secondary-300 dark:border-secondary-600">
              <div className="text-3xl mb-2">⚡</div>
              <h3 className="font-semibold text-dark dark:text-gray-100 mb-1">
                Lightning Fast
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Split bills in seconds, not minutes
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
