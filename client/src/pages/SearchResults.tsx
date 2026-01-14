import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, FileText, Calendar, ExternalLink, Sparkles, ArrowLeft } from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { getLoginUrl } from "@/const";

export default function SearchResults() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(useSearch());
  const initialKeyword = searchParams.get("q") || "";
  const [keyword, setKeyword] = useState(initialKeyword);

  useEffect(() => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);

  const { data: searchResults, isLoading } = trpc.policy.search.useQuery(
    { keyword: initialKeyword },
    { enabled: !!initialKeyword && isAuthenticated }
  );

  const analyzePolicy = trpc.policy.analyze.useMutation({
    onSuccess: (data: { reportId: number; status: "generating" }) => {
      setLocation(`/report/${data.reportId}`);
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    setLocation(`/search?q=${encodeURIComponent(keyword.trim())}`);
    window.location.reload();
  };

  const handleAnalyze = (policyId: number) => {
    analyzePolicy.mutate({ policyId });
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="输入政策关键词..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="pl-10 bg-card"
                />
              </div>
            </form>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Results Header */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">搜索结果</h1>
            <p className="text-muted-foreground">
              关键词：<span className="font-medium text-foreground">{initialKeyword}</span>
              {searchResults && (
                <span className="ml-4">
                  找到 <span className="font-medium text-foreground">{searchResults.policies.length}</span> 条相关政策
                </span>
              )}
            </p>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Results List */}
          {searchResults && searchResults.policies.length > 0 && (
            <div className="space-y-4">
              {searchResults.policies.map((policy: any) => (
                <Card key={policy.id} className="elegant-shadow hover:elegant-shadow-lg transition-all">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <CardTitle className="text-xl leading-tight">{policy.title}</CardTitle>
                        <CardDescription className="flex items-center gap-4 text-sm">
                          <span className="flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            {policy.sourceName}
                          </span>
                          {policy.publishDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {new Date(policy.publishDate).toLocaleDateString("zh-CN")}
                            </span>
                          )}
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => handleAnalyze(policy.id)}
                        disabled={analyzePolicy.isPending}
                        className="shrink-0"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        AI分析
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {policy.summary && (
                      <p className="text-sm text-muted-foreground line-clamp-3">{policy.summary}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <a
                        href={policy.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        查看原文
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Empty State */}
          {searchResults && searchResults.policies.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <div className="space-y-4">
                  <div className="w-16 h-16 rounded-full bg-secondary mx-auto flex items-center justify-center">
                    <Search className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold">未找到相关政策</h3>
                    <p className="text-sm text-muted-foreground">
                      尝试使用不同的关键词，或者稍后再试
                    </p>
                  </div>
                  <Button onClick={() => setLocation("/")} variant="outline">
                    返回首页
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
