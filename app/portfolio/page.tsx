"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePortfolioStore } from "@/lib/stores/portfolio-store";
import { GlassPanel } from "@/components/ui/glass-panel";
import {
  ResponsiveCard,
  ResponsiveCardHeader,
  ResponsiveCardTitle,
  ResponsiveCardContent,
} from "@/components/molecule/responsive-card";
import { ResponsiveContainer } from "@/components/molecule/responsive-container";
import { ResponsiveGrid } from "@/components/molecule/responsive-grid";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  LineChart,
  BarChart3,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Clock,
  Settings,
  Plus,
  PieChart,
  Info,
  ChevronRight,
  Bell,
  Briefcase,
  Wallet,
  Sparkles,
} from "lucide-react";
import { mockPortfolios } from "@/lib/data";
import { portfolioData } from "@/lib/utils/functions";

export default function PortfolioDashboardPage() {
  const {
    portfolios,
    selectedPortfolio,
    selectPortfolio,
    isLoading,
    setPortfolios,
  } = usePortfolioStore();
  const [timeframe, setTimeframe] = useState("1M"); // 1D, 1W, 1M, 3M, 1Y, ALL
  const [activeTab, setActiveTab] = useState("main");
  const [portfolioStats, setPortfolioStats] = useState(portfolioData);
  const isMobile = useIsMobile();

  // Load mock data
  useEffect(() => {
    if (portfolios.length === 0) {
      setPortfolios(mockPortfolios);
      selectPortfolio(mockPortfolios[0].id);
    }
  }, [portfolios, selectPortfolio, setPortfolios]);

  // Filter performance metrics based on selected timeframe
  const getTimeframeData = () => {
    if (!selectedPortfolio || !selectedPortfolio.performanceMetrics) {
      return { labels: [], data: [] };
    }

    const now = new Date();
    let startDate = new Date();

    switch (timeframe) {
      case "1D":
        startDate.setDate(now.getDate() - 1);
        break;
      case "1W":
        startDate.setDate(now.getDate() - 7);
        break;
      case "1M":
        startDate.setMonth(now.getMonth() - 1);
        break;
      case "3M":
        startDate.setMonth(now.getMonth() - 3);
        break;
      case "1Y":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case "ALL":
        startDate = new Date(0);
        break;
      default:
        startDate.setMonth(now.getMonth() - 1);
    }

    const filteredMetrics = selectedPortfolio.performanceMetrics.filter(
      (metric) => new Date(metric.date) >= startDate
    );

    return {
      labels: filteredMetrics.map((m) =>
        new Date(m.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      ),
      data: filteredMetrics.map((m) => m.value),
    };
  };

  // Calculate portfolio statistics
  const getPortfolioStats = () => {
    if (
      !selectedPortfolio ||
      !selectedPortfolio.performanceMetrics ||
      selectedPortfolio.performanceMetrics.length === 0
    ) {
      return {
        totalValue: 0,
        dayChange: 0,
        dayChangePercent: 0,
        cumulativeReturn: 0,
      };
    }

    const metrics = selectedPortfolio.performanceMetrics;
    const latestValue = metrics[metrics.length - 1].value;
    const previousDayValue =
      metrics.length > 1 ? metrics[metrics.length - 2].value : metrics[0].value;

    const dayChange = latestValue - previousDayValue;
    const dayChangePercent =
      previousDayValue !== 0 ? (dayChange / previousDayValue) * 100 : 0;
    const cumulativeReturn = metrics[metrics.length - 1].cumulativeReturn;

    const totalValue = selectedPortfolio.assets.reduce(
      (sum, asset) => sum + asset.amount * (asset.currentPrice || 0),
      0
    );

    return { totalValue, dayChange, dayChangePercent, cumulativeReturn };
  };

  const stats = getPortfolioStats();
  const chartData = getTimeframeData();

  // Get asset allocation by type
  const getAssetAllocation = () => {
    if (
      !selectedPortfolio ||
      !selectedPortfolio.assets ||
      selectedPortfolio.assets.length === 0
    ) {
      return [];
    }

    const assets = selectedPortfolio.assets;
    const totalValue = assets.reduce(
      (sum, asset) => sum + asset.amount * (asset.currentPrice || 0),
      0
    );

    if (totalValue === 0) return [];

    const allocationByType: { [key: string]: number } = {};
    assets.forEach((asset) => {
      const value = asset.amount * (asset.currentPrice || 0);
      const type = asset.type;

      if (!allocationByType[type]) {
        allocationByType[type] = 0;
      }

      allocationByType[type] += value;
    });

    return Object.entries(allocationByType)
      .map(([type, value]: [string, number]) => ({
        type: type.charAt(0).toUpperCase() + type.slice(1).replace("_", " "),
        value,
        percentage: (value / totalValue) * 100,
      }))
      .sort((a, b) => b.percentage - a.percentage);
  };

  const assetAllocation = getAssetAllocation();

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "low":
        return "bg-green-500";
      case "moderate":
        return "bg-yellow-500";
      case "high":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  if (isLoading && !selectedPortfolio) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)] flex-col gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        <p className="text-gray-400 text-sm">Loading portfolio data...</p>
      </div>
    );
  }

  // Color schemes for charts
  const chartColors = [
    "from-purple-600 to-blue-600",
    "from-pink-600 to-purple-600",
    "from-blue-600 to-cyan-600",
    "from-teal-600 to-green-600",
  ];

  const getRandomGradient = () => {
    const index = Math.floor(Math.random() * chartColors.length);
    return chartColors[index];
  };

  return (
    <ResponsiveContainer>
      <div className="space-y-5 sm:space-y-6 mb-16 sm:mb-0">
        {/* Portfolio Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 sm:items-center mb-2">
          <div className="flex flex-col">
            <h1 className="text-xl sm:text-2xl font-normal text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600">
              Portfolio Dashboard
            </h1>
            <p className="text-sm text-gray-400">
              {selectedPortfolio?.description ||
                "Your investment portfolio overview"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-full bg-gray-800/50 backdrop-blur-sm p-0.5 border border-gray-700">
              {portfolios.map((p) => (
                <button
                  key={p.id}
                  onClick={() => selectPortfolio(p.id)}
                  className={cn(
                    "px-3 py-1.5 text-xs sm:text-sm rounded-full transition-all",
                    selectedPortfolio?.id === p.id
                      ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md"
                      : "text-gray-300 hover:text-white"
                  )}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Portfolio Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <ResponsiveCard
            variant="glass"
            size="sm"
            withHover
            className="relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-600/20 to-transparent rounded-full -translate-x-5 -translate-y-5"></div>
            <ResponsiveCardHeader>
              <p className="text-xs text-gray-400">Total Value</p>
            </ResponsiveCardHeader>
            <ResponsiveCardContent>
              <div className="flex flex-col">
                <h3 className="text-lg sm:text-xl font-normal">
                  $
                  {stats.totalValue.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </h3>
                <div className="flex items-center text-xs text-green-400 mt-1">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +$489.53 (1.68%)
                </div>
              </div>
              <Briefcase className="absolute bottom-2 right-2 text-purple-500/20 h-8 w-8" />
            </ResponsiveCardContent>
          </ResponsiveCard>

          <ResponsiveCard
            variant="glass"
            size="sm"
            withHover
            className="relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-indigo-600/20 to-transparent rounded-full -translate-x-5 -translate-y-5"></div>
            <ResponsiveCardHeader>
              <p className="text-xs text-gray-400">24h Change</p>
            </ResponsiveCardHeader>
            <ResponsiveCardContent>
              <div className="flex flex-col">
                <h3 className="text-lg sm:text-xl font-normal">
                  $
                  {stats.dayChange.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </h3>
                <div className="flex items-center text-xs text-green-400 mt-1">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {stats.dayChangePercent.toFixed(2)}%
                </div>
              </div>
              <LineChart className="absolute bottom-2 right-2 text-indigo-500/20 h-8 w-8" />
            </ResponsiveCardContent>
          </ResponsiveCard>

          <ResponsiveCard
            variant="glass"
            size="sm"
            withHover
            className="relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-600/20 to-transparent rounded-full -translate-x-5 -translate-y-5"></div>
            <ResponsiveCardHeader>
              <p className="text-xs text-gray-400">Cumulative Return</p>
            </ResponsiveCardHeader>
            <ResponsiveCardContent>
              <div className="flex flex-col">
                <h3 className="text-lg sm:text-xl font-normal">
                  {stats.cumulativeReturn.toFixed(2)}%
                </h3>
                <div className="flex items-center text-xs text-green-400 mt-1">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +1.2% this month
                </div>
              </div>
              <BarChart3 className="absolute bottom-2 right-2 text-blue-500/20 h-8 w-8" />
            </ResponsiveCardContent>
          </ResponsiveCard>

          <ResponsiveCard
            variant="glass"
            size="sm"
            withHover
            className="relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-pink-600/20 to-transparent rounded-full -translate-x-5 -translate-y-5"></div>
            <ResponsiveCardHeader>
              <p className="text-xs text-gray-400">Active Strategies</p>
            </ResponsiveCardHeader>
            <ResponsiveCardContent>
              <div className="flex flex-col">
                <h3 className="text-lg sm:text-xl font-normal">
                  {selectedPortfolio?.strategies?.filter((s) => s.isActive)
                    .length || 0}
                </h3>
                <div className="flex items-center text-xs text-gray-400 mt-1">
                  <Clock className="h-3 w-3 mr-1" />
                  Last modified: 2d ago
                </div>
              </div>
              <Sparkles className="absolute bottom-2 right-2 text-pink-500/20 h-8 w-8" />
            </ResponsiveCardContent>
          </ResponsiveCard>
        </div>

        {/* Portfolio Chart */}
        <ResponsiveCard variant="glass" size="lg" withHover>
          <ResponsiveCardHeader withBorder>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center w-full gap-3">
              <ResponsiveCardTitle>Portfolio Performance</ResponsiveCardTitle>
              <div className="flex items-center space-x-1 bg-gray-800/50 rounded-full p-0.5">
                {["1D", "1W", "1M", "3M", "1Y", "ALL"].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={cn(
                      "px-2 py-1 text-xs rounded-full transition-colors",
                      timeframe === tf
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm"
                        : "text-gray-400 hover:text-white"
                    )}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </ResponsiveCardHeader>
          <ResponsiveCardContent>
            <div className="h-60 w-full">
              {/* Chart SVG - Placeholder for actual chart component */}
              <div className="h-full w-full relative rounded-lg overflow-hidden bg-gradient-to-b from-purple-900/10 to-transparent border border-gray-800/50">
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 600 240"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0,200 C100,180 150,100 200,120 C250,140 300,80 350,60 C400,40 450,60 500,40 C550,20 600,10 600,10"
                    fill="none"
                    stroke="url(#lineGradient)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M0,200 C100,180 150,100 200,120 C250,140 300,80 350,60 C400,40 450,60 500,40 C550,20 600,10 600,10 L600,240 L0,240 Z"
                    fill="url(#areaGradient)"
                    strokeWidth="0"
                  />
                  <defs>
                    <linearGradient
                      id="lineGradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#9333ea" />
                      <stop offset="100%" stopColor="#4f46e5" />
                    </linearGradient>
                    <linearGradient
                      id="areaGradient"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#9333ea" stopOpacity="0.3" />
                      <stop
                        offset="100%"
                        stopColor="#4f46e5"
                        stopOpacity="0.05"
                      />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="absolute bottom-0 left-0 right-0 flex justify-between px-4 py-2 text-xs text-gray-500">
                  {Array(8)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i}>
                        {chartData.labels?.[
                          i * Math.ceil(chartData.labels?.length / 8)
                        ] || `Jul ${22 + i}`}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </ResponsiveCardContent>
        </ResponsiveCard>

        {/* Two column layout for larger screens, stacked for mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Assets Table */}
          <div className="lg:col-span-2">
            <ResponsiveCard variant="glass" size="md" className="h-full">
              <ResponsiveCardHeader withBorder>
                <div className="flex items-center justify-between w-full">
                  <ResponsiveCardTitle>Assets</ResponsiveCardTitle>
                  <button className="inline-flex items-center px-2.5 py-1.5 text-xs rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm hover:brightness-110 transition-all">
                    <Plus className="h-3 w-3 mr-1" />
                    Add Asset
                  </button>
                </div>
              </ResponsiveCardHeader>
              <ResponsiveCardContent>
                <div className="overflow-x-auto -mx-4 px-4">
                  <table className="min-w-full divide-y divide-gray-800/50">
                    <thead>
                      <tr>
                        <th className="py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Asset
                        </th>
                        {!isMobile && (
                          <th className="py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                            Price
                          </th>
                        )}
                        <th className="py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Holdings
                        </th>
                        <th className="py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Value
                        </th>
                        {!isMobile && (
                          <th className="py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                            Alloc.
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/30">
                      {selectedPortfolio?.assets
                        .slice(0, isMobile ? 5 : undefined)
                        .map((asset) => {
                          const value =
                            asset.amount * (asset.currentPrice || 0);
                          const totalValue = selectedPortfolio.assets.reduce(
                            (sum, a) => sum + a.amount * (a.currentPrice || 0),
                            0
                          );
                          const allocation =
                            totalValue > 0 ? (value / totalValue) * 100 : 0;
                          return (
                            <tr
                              key={asset.id}
                              className="hover:bg-white/5 transition-colors group"
                            >
                              <td className="py-3 whitespace-nowrap">
                                <div className="flex items-center">
                                  <div
                                    className={`h-6 w-6 rounded-full flex items-center justify-center bg-gradient-to-br ${getRandomGradient()} mr-2`}
                                  >
                                    {asset.symbol.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium">
                                      {asset.symbol}
                                    </div>
                                    <div className="text-xs text-gray-400">
                                      {asset.name}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              {!isMobile && (
                                <td className="py-3 whitespace-nowrap text-right text-sm">
                                  $
                                  {asset.currentPrice?.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </td>
                              )}
                              <td className="py-3 whitespace-nowrap text-right text-sm">
                                {asset.amount.toLocaleString("en-US", {
                                  minimumFractionDigits:
                                    asset.type === "stablecoin" ? 2 : 6,
                                  maximumFractionDigits:
                                    asset.type === "stablecoin" ? 2 : 6,
                                })}
                              </td>
                              <td className="py-3 whitespace-nowrap text-right text-sm">
                                $
                                {value.toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              {!isMobile && (
                                <td className="py-3 whitespace-nowrap text-right text-sm">
                                  <div className="flex items-center justify-end">
                                    <span className="mr-2">
                                      {allocation.toFixed(1)}%
                                    </span>
                                    <div className="w-12 bg-gray-700/50 rounded-full h-1.5">
                                      <div
                                        className={`h-1.5 rounded-full bg-gradient-to-r ${getRandomGradient()}`}
                                        style={{ width: `${allocation}%` }}
                                      ></div>
                                    </div>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}

                      {isMobile &&
                        selectedPortfolio?.assets?.length &&
                        selectedPortfolio.assets.length > 5 && (
                          <tr>
                            <td colSpan={4} className="text-center py-2">
                              <button className="text-xs text-gray-400 hover:text-white transition-colors flex items-center justify-center w-full">
                                View all {selectedPortfolio?.assets?.length}{" "}
                                assets
                                <ChevronRight className="h-3 w-3 ml-1" />
                              </button>
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </ResponsiveCardContent>
            </ResponsiveCard>
          </div>

          {/* Right column */}
          <div className="space-y-5 sm:space-y-6">
            {/* Asset Allocation */}
            <ResponsiveCard variant="glass" size="md">
              <ResponsiveCardHeader withBorder>
                <ResponsiveCardTitle>Asset Allocation</ResponsiveCardTitle>
              </ResponsiveCardHeader>
              <ResponsiveCardContent>
                <div className="space-y-3">
                  {assetAllocation.map((item, index) => (
                    <div key={index}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-sm">{item.type}</span>
                        <span className="text-sm font-medium">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-800/50 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full bg-gradient-to-r ${
                            chartColors[index % chartColors.length]
                          }`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <button className="mt-4 w-full px-4 py-2 bg-gradient-to-r from-purple-600/20 to-indigo-600/20 hover:from-purple-600/30 hover:to-indigo-600/30 rounded-lg text-sm transition-colors text-white flex items-center justify-center">
                  <Sparkles className="h-3 w-3 mr-2" />
                  Optimize Allocation
                </button>
              </ResponsiveCardContent>
            </ResponsiveCard>

            {/* Strategies */}
            <ResponsiveCard variant="glass" size="md">
              <ResponsiveCardHeader withBorder>
                <div className="flex items-center justify-between w-full">
                  <ResponsiveCardTitle>Strategies</ResponsiveCardTitle>
                  <button className="text-xs text-gray-400 hover:text-white transition-colors">
                    Add
                  </button>
                </div>
              </ResponsiveCardHeader>
              <ResponsiveCardContent>
                <div className="space-y-3">
                  {selectedPortfolio?.strategies
                    ?.slice(0, isMobile ? 2 : 3)
                    .map((strategy) => (
                      <div
                        key={strategy.id}
                        className="p-3 rounded-lg bg-gradient-to-br from-gray-800/50 to-gray-800/20 border border-gray-700/50 hover:border-purple-500/30 transition-all group"
                      >
                        <div className="flex justify-between items-center">
                          <h3 className="font-medium text-sm group-hover:text-purple-400 transition-colors">
                            {strategy.name}
                          </h3>
                          <span
                            className={cn(
                              "text-xs px-2 py-0.5 rounded-full",
                              strategy.isActive
                                ? "bg-green-900/30 text-green-400 border border-green-500/30"
                                : "bg-red-900/30 text-red-400 border border-red-500/30"
                            )}
                          >
                            {strategy.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 my-1.5">
                          {strategy.description}
                        </p>
                        <div className="flex justify-between text-xs mt-2">
                          <span className="text-gray-400">Allocation</span>
                          <span>{strategy.targetAllocation}%</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Risk Level</span>
                          <div className="flex items-center gap-2">
                            <div
                              className={cn(
                                "w-2 h-2 rounded-full",
                                getRiskColor(strategy.riskLevel || "low")
                              )}
                            ></div>
                            <span>
                              {strategy.riskLevel
                                ? strategy.riskLevel.charAt(0).toUpperCase() +
                                  strategy.riskLevel.slice(1)
                                : "N/A"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}

                  {(!selectedPortfolio?.strategies ||
                    selectedPortfolio.strategies.length === 0) && (
                    <div className="text-center py-6 flex flex-col items-center">
                      <div className="mb-3 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-full p-3">
                        <PieChart className="h-6 w-6 text-purple-400" />
                      </div>
                      <p className="text-sm text-gray-400">
                        No strategies configured yet
                      </p>
                      <button className="mt-2 text-xs text-purple-400 hover:text-purple-300 transition-colors">
                        Add your first strategy
                      </button>
                    </div>
                  )}
                </div>

                {selectedPortfolio?.strategies &&
                  selectedPortfolio.strategies.length > 0 && (
                    <button className="mt-3 w-full px-4 py-2 bg-gray-800/50 hover:bg-gray-800 rounded-lg text-xs transition-colors text-gray-300 flex items-center justify-center">
                      View All Strategies
                      <ChevronRight className="h-3 w-3 ml-1" />
                    </button>
                  )}
              </ResponsiveCardContent>
            </ResponsiveCard>

            {/* Recent Transactions */}
            <ResponsiveCard
              variant="glass"
              size="md"
              className={isMobile ? "mb-20" : ""}
            >
              <ResponsiveCardHeader withBorder>
                <div className="flex items-center justify-between w-full">
                  <ResponsiveCardTitle>Recent Transactions</ResponsiveCardTitle>
                  <Link
                    href="/portfolio/transactions"
                    className="text-xs text-gray-400 hover:text-white transition-colors flex items-center"
                  >
                    View All
                    <ChevronRight className="h-3 w-3 ml-1" />
                  </Link>
                </div>
              </ResponsiveCardHeader>
              <ResponsiveCardContent>
                <div className="space-y-3">
                  <div className="flex items-center border-b border-gray-800/30 pb-3">
                    <div className="h-8 w-8 rounded-full bg-green-900/30 border border-green-500/30 flex items-center justify-center mr-3">
                      <TrendingUp className="h-4 w-4 text-green-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Buy BTC</p>
                        <p className="text-sm font-medium text-green-400">
                          +0.05 BTC
                        </p>
                      </div>
                      <div className="flex justify-between text-xs">
                        <div className="flex items-center text-gray-400">
                          <Clock className="h-3 w-3 mr-1" />2 days ago
                        </div>
                        <p className="text-gray-400">$1,982.45</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center border-b border-gray-800/30 pb-3">
                    <div className="h-8 w-8 rounded-full bg-red-900/30 border border-red-500/30 flex items-center justify-center mr-3">
                      <TrendingDown className="h-4 w-4 text-red-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Sell ETH</p>
                        <p className="text-sm font-medium text-red-400">
                          -1.5 ETH
                        </p>
                      </div>
                      <div className="flex justify-between text-xs">
                        <div className="flex items-center text-gray-400">
                          <Clock className="h-3 w-3 mr-1" />5 days ago
                        </div>
                        <p className="text-gray-400">$2,894.32</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-blue-900/30 border border-blue-500/30 flex items-center justify-center mr-3">
                      <Settings className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Rebalance</p>
                        <p className="text-sm font-medium">Auto</p>
                      </div>
                      <div className="flex justify-between text-xs">
                        <div className="flex items-center text-gray-400">
                          <Clock className="h-3 w-3 mr-1" />1 week ago
                        </div>
                        <p className="text-gray-400">Strategy Update</p>
                      </div>
                    </div>
                  </div>
                </div>
              </ResponsiveCardContent>
            </ResponsiveCard>
          </div>
        </div>
      </div>
    </ResponsiveContainer>
  );
}
