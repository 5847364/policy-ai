import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Search, FileText, Clock, Bookmark, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { getLoginUrl } from "@/const";

export default function History() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  const { data: searchHistory, isLoading: loadingSearch } = trpc.history.search.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const { data: reports, isLoading: loadingReports } = trpc.report.list.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const { data: savedReports, isLoading: loadingSaved } = trpc.report.saved.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  if (!isAuthenticated) {
    return null;
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "generating":
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "completed":
        return "已完成";
      case "generating":
        return "生成中";
      case "failed":
        return "失败";
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold">历史记录</h1>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-5xl mx-auto">
          <Tabs defaultValue="reports" className="space-y-6">
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="reports">
                <FileText className="w-4 h-4 mr-2" />
                我的报告
              </TabsTrigger>
              <TabsTrigger value="saved">
                <Bookmark className="w-4 h-4 mr-2" />
                收藏
              </TabsTrigger>
              <TabsTrigger value="search">
                <Search className="w-4 h-4 mr-2" />
                搜索历史
              </TabsTrigger>
            </TabsList>

            {/* Reports Tab */}
            <TabsContent value="reports" className="space-y-4">
              {loadingReports && (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <CardHeader>
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}

              {reports && reports.length === 0 && (
                <Card className="text-center py-12">
                  <CardContent>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-secondary mx-auto flex items-center justify-center">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">暂无报告</h3>
                        <p className="text-sm text-muted-foreground">
                          搜索政策并生成分析报告后将显示在这里
                        </p>
                      </div>
                      <Button onClick={() => setLocation("/")}>开始搜索</Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {reports && reports.length > 0 && (
                <div className="space-y-4">
                  {reports.map((report: any) => (
                    <Card
                      key={report.id}
                      className="elegant-shadow hover:elegant-shadow-lg transition-all cursor-pointer"
                      onClick={() => setLocation(`/report/${report.id}`)}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <CardTitle className="text-lg leading-tight">{report.title}</CardTitle>
                            <CardDescription className="flex items-center gap-4 text-sm">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {new Date(report.createdAt).toLocaleString("zh-CN")}
                              </span>
                              <span className="flex items-center gap-1">
                                {getStatusIcon(report.status)}
                                {getStatusText(report.status)}
                              </span>
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Saved Tab */}
            <TabsContent value="saved" className="space-y-4">
              {loadingSaved && (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <Card key={i}>
                      <CardHeader>
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}

              {savedReports && savedReports.length === 0 && (
                <Card className="text-center py-12">
                  <CardContent>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-secondary mx-auto flex items-center justify-center">
                        <Bookmark className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">暂无收藏</h3>
                        <p className="text-sm text-muted-foreground">
                          收藏重要的分析报告以便快速访问
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {savedReports && savedReports.length > 0 && (
                <div className="space-y-4">
                  {savedReports.map((item: any) => (
                    <Card
                      key={item.report.id}
                      className="elegant-shadow hover:elegant-shadow-lg transition-all cursor-pointer"
                      onClick={() => setLocation(`/report/${item.report.id}`)}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <CardTitle className="text-lg leading-tight">{item.report.title}</CardTitle>
                            <CardDescription className="flex items-center gap-4 text-sm">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                收藏于 {new Date(item.savedAt).toLocaleString("zh-CN")}
                              </span>
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Search History Tab */}
            <TabsContent value="search" className="space-y-4">
              {loadingSearch && (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}

              {searchHistory && searchHistory.length === 0 && (
                <Card className="text-center py-12">
                  <CardContent>
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-secondary mx-auto flex items-center justify-center">
                        <Search className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">暂无搜索历史</h3>
                        <p className="text-sm text-muted-foreground">
                          开始搜索政策关键词
                        </p>
                      </div>
                      <Button onClick={() => setLocation("/")}>开始搜索</Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {searchHistory && searchHistory.length > 0 && (
                <div className="space-y-4">
                  {searchHistory.map((item: any) => (
                    <Card
                      key={item.id}
                      className="elegant-shadow hover:elegant-shadow-lg transition-all cursor-pointer"
                      onClick={() => setLocation(`/search?q=${encodeURIComponent(item.keyword)}`)}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <CardTitle className="text-lg leading-tight flex items-center gap-2">
                              <Search className="w-5 h-5 text-primary" />
                              {item.keyword}
                            </CardTitle>
                            <CardDescription className="flex items-center gap-4 text-sm">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {new Date(item.createdAt).toLocaleString("zh-CN")}
                              </span>
                              {item.resultsCount > 0 && (
                                <Badge variant="secondary">{item.resultsCount} 条结果</Badge>
                              )}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
