"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

interface Category {
  name: string;
  total: number;
  percentage: number;
  items: string[];
  [key: string]: string | number | string[];
}

interface Analysis {
  categories: Category[];
  summary: string;
  topCategory: string;
  insights: string[];
  totalSpent: number;
  itemCount: number;
}

const COLORS = ['#3f7f73', '#d6bfa3', '#a49fe8', '#8bc4be', '#c7a482', '#89604a', '#5ea49d', '#b88a64'];

export default function SpendingAnalysisPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const fetchAnalysis = async () => {
    try {
      const response = await fetch("/api/spending/analyze");
      if (response.ok) {
        const data = await response.json();
        setAnalysis(data);
      }
    } catch (error) {
      console.error("Error fetching analysis:", error);
    } finally {
      setLoading(false);
    }
  };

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
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-primary dark:text-primary-300">
                Spending Analysis
              </h1>
              <p className="text-gray-700 dark:text-gray-300">
                AI-powered insights into your spending habits
              </p>
            </div>
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>

          {loading ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-600 dark:text-gray-400">Analyzing your spending...</p>
              </CardContent>
            </Card>
          ) : !analysis || analysis.categories.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {analysis?.summary || "No spending data available yet."}
                </p>
                <Link href="/sessions/new">
                  <Button>Upload Your First Receipt</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Total Spent</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-primary dark:text-primary-300">
                      ${analysis.totalSpent.toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Across {analysis.itemCount} items
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Top Category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-secondary dark:text-secondary-400">
                      {analysis.topCategory}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Most spending here
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Categories</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-accent dark:text-accent">
                      {analysis.categories.length}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Different spending types
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Pie Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Spending by Category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={analysis.categories}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={(entry: any) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="total"
                        >
                          {analysis.categories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Bar Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Category Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analysis.categories}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                        <Bar dataKey="total" fill="#3f7f73" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>AI-Powered Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {analysis.summary}
                  </p>
                </CardContent>
              </Card>

              {/* Insights */}
              {analysis.insights && analysis.insights.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Key Insights</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.insights.map((insight, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-primary dark:text-primary-300 mt-1">💡</span>
                          <span className="text-gray-700 dark:text-gray-300">{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Category Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Category Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysis.categories.map((category, index) => (
                      <div
                        key={index}
                        className="p-4 bg-primary-50 dark:bg-gray-700 rounded-lg border border-primary-200 dark:border-gray-600"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-semibold text-dark dark:text-gray-100">
                              {category.name}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {category.items.length} items
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-primary dark:text-primary-300">
                              ${category.total.toFixed(2)}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {category.percentage.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {category.items.slice(0, 5).map((item, idx) => (
                            <span
                              key={idx}
                              className="text-xs bg-white dark:bg-gray-800 text-dark dark:text-gray-200 px-2 py-1 rounded border border-primary-200 dark:border-gray-600"
                            >
                              {item}
                            </span>
                          ))}
                          {category.items.length > 5 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 px-2 py-1">
                              +{category.items.length - 5} more
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Refresh Button */}
              <div className="flex justify-center">
                <Button onClick={fetchAnalysis} disabled={loading}>
                  {loading ? "Analyzing..." : "Refresh Analysis"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
