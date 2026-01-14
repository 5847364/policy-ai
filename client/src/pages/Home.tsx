import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, FileText, Brain, History, Sparkles, TrendingUp, Shield } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useState } from "react";
import { useLocation } from "wouter";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [, setLocation] = useLocation();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }
    
    setLocation(`/search?q=${encodeURIComponent(keyword.trim())}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-semibold">政策分析助手</h1>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Button variant="ghost" onClick={() => setLocation("/history")}>
                  <History className="w-4 h-4 mr-2" />
                  历史记录
                </Button>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">{user?.name}</span>
                </div>
              </>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>登录</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <div className="container py-20 md:py-32">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              <span>AI驱动的政策分析平台</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
              智能政策搜索
              <br />
              <span className="text-primary">深度分析报告</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              输入关键词，自动爬取国家政府网站的最新政策信息，利用AI技术生成专业的图文分析报告
            </p>

            {/* Search Form */}
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="输入政策关键词，例如：数字经济、碳中和、乡村振兴..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="pl-12 h-14 text-base sm:text-lg bg-card shadow-lg border-2 focus:border-primary transition-all"
                  />
                </div>
                <Button type="submit" size="lg" className="h-14 px-8 shadow-lg w-full sm:w-auto">
                  <Search className="w-5 h-5 mr-2" />
                  搜索分析
                </Button>
              </div>
            </form>

            {/* Quick Examples */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-muted-foreground">热门搜索：</span>
              {["数字经济", "碳中和", "乡村振兴", "人工智能"].map((example) => (
                <Button
                  key={example}
                  variant="outline"
                  size="sm"
                  onClick={() => setKeyword(example)}
                  className="rounded-full"
                >
                  {example}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="bg-card/50 backdrop-blur-sm border-y py-20">
          <div className="container">
            <div className="max-w-6xl mx-auto">
              <h2 className="text-3xl font-bold text-center mb-12">核心功能</h2>
              <div className="grid md:grid-cols-3 gap-8">
                <Card className="elegant-shadow hover:elegant-shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Search className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle>智能政策搜索</CardTitle>
                    <CardDescription>
                      自动爬取中国政府网、各部委官网的最新政策文件和公告
                    </CardDescription>
                  </CardHeader>
                </Card>

                <Card className="elegant-shadow hover:elegant-shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Brain className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle>AI深度分析</CardTitle>
                    <CardDescription>
                      利用大语言模型提取关键要点、分析影响范围、生成实施建议
                    </CardDescription>
                  </CardHeader>
                </Card>

                <Card className="elegant-shadow hover:elegant-shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <TrendingUp className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle>图文报告生成</CardTitle>
                    <CardDescription>
                      生成包含图表、配图的可视化政策分析报告，支持导出和分享
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Section */}
        <div className="container py-20">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium">
              <Shield className="w-4 h-4" />
              <span>专业可靠</span>
            </div>
            <h2 className="text-3xl font-bold">为什么选择我们</h2>
            <p className="text-lg text-muted-foreground">
              我们致力于为政策研究人员、企业决策者、学术机构提供高效、准确的政策分析工具，
              帮助您快速理解政策要点，把握政策机遇。
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card/50 backdrop-blur-sm py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© 2026 政策分析助手 - 让政策分析更简单</p>
        </div>
      </footer>
    </div>
  );
}
