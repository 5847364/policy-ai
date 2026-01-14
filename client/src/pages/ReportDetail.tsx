import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Download, Bookmark, CheckCircle2, AlertCircle, Loader2, TrendingUp, Target, Lightbulb, Calendar } from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useEffect, useState } from "react";
import { getLoginUrl } from "@/const";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function ReportDetail() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/report/:id");
  const reportId = params?.id ? parseInt(params.id) : 0;
  const [pollingEnabled, setPollingEnabled] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  const { data: report, isLoading, refetch } = trpc.report.getById.useQuery(
    { id: reportId },
    {
      enabled: !!reportId && isAuthenticated,
      refetchInterval: pollingEnabled ? 3000 : false,
    }
  );

  const saveReport = trpc.report.save.useMutation();

  useEffect(() => {
    if (report?.status === "completed" || report?.status === "failed") {
      setPollingEnabled(false);
    }
  }, [report?.status]);

  const handleSave = () => {
    saveReport.mutate({ reportId });
  };

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
        <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container py-4">
            <Skeleton className="h-8 w-48" />
          </div>
        </header>
        <main className="container py-8">
          <div className="max-w-5xl mx-auto space-y-6">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-64 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center space-y-4">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
            <h3 className="text-lg font-semibold">报告不存在</h3>
            <Button onClick={() => setLocation("/")}>返回首页</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const keyPoints = report.keyPoints ? JSON.parse(report.keyPoints) : [];
  const impactAnalysis = report.impactAnalysis ? JSON.parse(report.impactAnalysis) : null;
  const recommendations = report.recommendations ? JSON.parse(report.recommendations) : [];
  const visualData = report.visualData ? JSON.parse(report.visualData) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleSave} disabled={saveReport.isPending}>
                <Bookmark className="w-4 h-4 mr-2" />
                收藏
              </Button>
              <Button variant="outline" disabled={report.status !== "completed"}>
                <Download className="w-4 h-4 mr-2" />
                导出报告
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{report.title}</h1>
            <p className="text-sm text-muted-foreground">
              生成时间：{new Date(report.createdAt).toLocaleString("zh-CN")}
            </p>
          </div>

          {/* Status */}
          {report.status === "generating" && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">AI正在分析政策内容...</p>
                    <Progress value={66} className="h-2" />
                    <p className="text-sm text-muted-foreground">预计需要30-60秒</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {report.status === "failed" && (
            <Card className="bg-destructive/5 border-destructive/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <AlertCircle className="w-6 h-6 text-destructive" />
                  <div className="flex-1">
                    <p className="font-medium">分析失败</p>
                    <p className="text-sm text-muted-foreground">{report.errorMessage || "未知错误"}</p>
                  </div>
                  <Button onClick={() => refetch()}>重试</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {report.status === "completed" && (
            <>
              {/* Success Banner */}
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <CheckCircle2 className="w-6 h-6 text-primary" />
                    <p className="font-medium">分析完成</p>
                  </div>
                </CardContent>
              </Card>

              {/* Key Points */}
              <Card className="elegant-shadow">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-primary" />
                    <CardTitle>关键要点</CardTitle>
                  </div>
                  <CardDescription>政策的核心内容和重点</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {keyPoints.map((point: string, index: number) => (
                      <li key={index} className="flex gap-3">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-medium flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="flex-1">{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Impact Analysis */}
              {impactAnalysis && (
                <Card className="elegant-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      <CardTitle>影响范围分析</CardTitle>
                    </div>
                    <CardDescription>政策的影响领域和程度</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm text-muted-foreground">影响范围</h4>
                        <p>{impactAnalysis.scope}</p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm text-muted-foreground">实施时间线</h4>
                        <p className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {impactAnalysis.timeline}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-muted-foreground">受影响行业</h4>
                      <div className="flex flex-wrap gap-2">
                        {impactAnalysis.industries.map((industry: string, index: number) => (
                          <span
                            key={index}
                            className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm"
                          >
                            {industry}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-muted-foreground">受影响地区</h4>
                      <div className="flex flex-wrap gap-2">
                        {impactAnalysis.regions.map((region: string, index: number) => (
                          <span
                            key={index}
                            className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm"
                          >
                            {region}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-muted-foreground">重要性评估</h4>
                      <p className="p-4 rounded-lg bg-secondary/50">{impactAnalysis.significance}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Visual Data */}
              {visualData && visualData.impactAreas && visualData.impactAreas.length > 0 && (
                <Card className="elegant-shadow">
                  <CardHeader>
                    <CardTitle>影响程度可视化</CardTitle>
                    <CardDescription>各领域受政策影响的程度评分（1-10分）</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={visualData.impactAreas}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="area" />
                        <YAxis domain={[0, 10]} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="level" fill="hsl(var(--primary))" name="影响程度" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* Recommendations */}
              <Card className="elegant-shadow">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-primary" />
                    <CardTitle>实施建议</CardTitle>
                  </div>
                  <CardDescription>针对政策的具体实施建议</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {recommendations.map((rec: string, index: number) => (
                      <li key={index} className="flex gap-3">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-medium flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="flex-1">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Timeline */}
              {visualData && visualData.timeline && visualData.timeline.length > 0 && (
                <Card className="elegant-shadow">
                  <CardHeader>
                    <CardTitle>政策时间线</CardTitle>
                    <CardDescription>关键时间节点和事件</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {visualData.timeline.map((item: any, index: number) => (
                        <div key={index} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-3 h-3 rounded-full bg-primary" />
                            {index < visualData.timeline.length - 1 && (
                              <div className="w-0.5 h-full bg-border mt-2" />
                            )}
                          </div>
                          <div className="flex-1 pb-4">
                            <p className="font-semibold text-sm text-primary">{item.date}</p>
                            <p className="text-sm text-muted-foreground mt-1">{item.event}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
