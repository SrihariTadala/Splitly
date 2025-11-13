"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Friend {
  id: number;
  name: string;
  email: string | null;
  isSelf: boolean;
  createdAt: string;
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      if (editingId) {
        // Update existing friend
        const response = await fetch(`/api/friends/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email }),
        });
        if (response.ok) {
          await fetchFriends();
          setEditingId(null);
          setName("");
          setEmail("");
        } else {
          const error = await response.json();
          alert(`Error: ${error.error || 'Failed to update friend'}`);
        }
      } else {
        // Create new friend
        const response = await fetch("/api/friends", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email }),
        });
        if (response.ok) {
          await fetchFriends();
          setName("");
          setEmail("");
        } else {
          const error = await response.json();
          alert(`Error: ${error.error || 'Failed to create friend'}`);
        }
      }
    } catch (error) {
      console.error("Error saving friend:", error);
      alert(`Network error: ${error instanceof Error ? error.message : 'Failed to connect to server'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (friend: Friend) => {
    setEditingId(friend.id);
    setName(friend.name);
    setEmail(friend.email || "");
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this friend?")) return;

    try {
      const response = await fetch(`/api/friends/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        await fetchFriends();
      }
    } catch (error) {
      console.error("Error deleting friend:", error);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setName("");
    setEmail("");
  };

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
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-primary dark:text-primary-300">
              Manage Friends
            </h1>
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add/Edit Friend Form */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {editingId ? "Edit Friend" : "Add New Friend"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter friend's name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email (optional)</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="friend@example.com"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={loading} className="flex-1">
                      {loading
                        ? "Saving..."
                        : editingId
                        ? "Update Friend"
                        : "Add Friend"}
                    </Button>
                    {editingId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancel}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Friends List */}
            <Card>
              <CardHeader>
                <CardTitle>Your Friends ({friends.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {friends.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    No friends added yet. Add your first friend!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {friends.map((friend) => (
                      <div
                        key={friend.id}
                        className={`flex items-center justify-between p-3 rounded-lg ${friend.isSelf ? 'bg-primary-50 dark:bg-gray-700 border-2 border-primary-200 dark:border-primary-500' : 'bg-gray-50 dark:bg-gray-700'}`}
                      >
                        <div className="flex-1">
                          <p className="font-medium text-dark dark:text-gray-100">
                            {friend.isSelf ? `${friend.name} (You)` : friend.name}
                          </p>
                          {friend.email && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {friend.email}
                            </p>
                          )}
                        </div>
                        {!friend.isSelf && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(friend)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(friend.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
