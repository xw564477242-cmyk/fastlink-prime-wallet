import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { backendRuntime } from "@/lib/backend-api";

export const Route = createFileRoute("/withdraw")({
  component: WithdrawPage,
});

export function WithdrawPage() {
  return (
    <MobileShell>
      <StatusBar title="USDT 提币" />
      <main className="space-y-4 px-6 pb-10 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> Home
        </Link>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>USDT 提币</CardTitle>
              <Badge variant="outline">{backendRuntime.environment ?? "环境未配置"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p role="status" className="text-sm text-muted-foreground">
              提币暂不可用。
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>可用余额、目标地址及网络</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">可用余额、目标地址及网络信息暂不可用。</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>金额及费用</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">金额及费用信息暂不可用。</p>
          </CardContent>
        </Card>
        <Button className="w-full" disabled>
          二次确认
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>订单状态</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">暂无提币订单。</p>
          </CardContent>
        </Card>
      </main>
    </MobileShell>
  );
}
