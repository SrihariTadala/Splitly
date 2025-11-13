"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Friend {
  id: number;
  name: string;
  email: string | null;
}

export default function NewSessionPage() {
  const router = useRouter();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriendIds, setSelectedFriendIds] = useState<number[]>([]);
  const [payerName, setPayerName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const response = await fetch("/api/friends");
      const data = await response.json();
      // Ensure data is an array before setting
      if (Array.isArray(data)) {
        setFriends(data);
      } else {
        console.error("Friends API returned non-array:", data);
        setFriends([]);
      }
    } catch (error) {
      console.error("Error fetching friends:", error);
      setFriends([]);
    }
  };

  const toggleFriend = (friendId: number) => {
    setSelectedFriendIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerName.trim() || selectedFriendIds.length === 0) {
      alert("Please enter payer name and select at least one friend");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payerName: payerName.trim(),
          friendIds: selectedFriendIds,
        }),
      });

      if (response.ok) {
        const session = await response.json();
        router.push(`/sessions/${session.id}`);
      } else {
        alert("Failed to create session");
      }
    } catch (error) {
      console.error("Error creating session:", error);
      alert("Failed to create session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* User Menu */}
          <div className="flex justify-end items-center gap-3 mb-4">
            <DarkModeToggle />
            <UserButton afterSignOutUrl="/sign-in" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-primary dark:text-primary-300">
              New Session
            </h1>
            <Link href="/">
              <Button variant="outline">Cancel</Button>
            </Link>
          </div>

          {friends.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-500 mb-4">
                  You haven&apos;t added any friends yet.
                </p>
                <Link href="/friends">
                  <Button>Add Friends First</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Payer Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Who is paying?</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>
                    <Label htmlFor="payerName">Payer *</Label>
                    <select
                      id="payerName"
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      required
                      className="w-full px-3 py-2 border-2 border-primary-200 rounded-md bg-white dark:bg-gray-800 text-dark dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <option value="">Select who is paying...</option>
                      {friends.map((friend) => (
                        <option key={friend.id} value={friend.name}>
                          {friend.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      This is the person who paid for the receipt(s).
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Friend Selection */}
              <Card>
                <CardHeader>
                  <CardTitle>
                    Select Friends for this Session
                    {selectedFriendIds.length > 0 && (
                      <Badge variant="secondary" className="ml-2">
                        {selectedFriendIds.length} selected
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {friends.map((friend) => {
                      const isSelected = selectedFriendIds.includes(friend.id);
                      return (
                        <div
                          key={friend.id}
                          onClick={() => toggleFriend(friend.id)}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            isSelected
                              ? "border-primary bg-primary-50 dark:bg-gray-700 dark:border-primary-400"
                              : "border-primary-200 hover:border-primary-300 dark:border-gray-600 dark:hover:border-gray-500"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-dark dark:text-gray-100">
                                {friend.name}
                              </p>
                              {friend.email && (
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {friend.email}
                                </p>
                              )}
                            </div>
                            {isSelected && (
                              <div className="text-primary dark:text-primary-300 text-xl font-bold">✓</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading || selectedFriendIds.length === 0}
                className="w-full"
                size="lg"
              >
                {loading ? "Creating Session..." : "Create Session"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
