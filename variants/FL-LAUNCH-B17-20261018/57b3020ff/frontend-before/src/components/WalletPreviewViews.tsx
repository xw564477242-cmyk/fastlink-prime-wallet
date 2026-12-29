import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FileCheck2,
  History,
  Layers,
  Link2,
  LockKeyhole,
  Plus,
  QrCode,
  ScanLine,
  Shield,
  Smartphone,
  UserRound,
  Wallet,
} from "lucide-react";
import { MobileShell, StatusBar } from "./MobileShell";
import { useBackendSession } from "@/lib/backend-session";
import { useCardListPages } from "@/hooks/use-card-list-pages";

// Presentation only. This module cannot issue payments, quotes, KYC or account requests.
// Static currency/network choices describe the inherited screen, never real accounts or balances.

function Page({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <MobileShell>
      <StatusBar title={title} />
      <main className="px-6 pb-8 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" />
          返回首页
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold">{title}</h1>
        {subtitle && (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        )}
        {children}
      </main>
    </MobileShell>
  );
}

export function PreviewNotice({ children }: { children: ReactNode }) {
  return (
    <div
      className="mt-5 flex gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs leading-relaxed text-muted-foreground"
      role="status"
    >
      <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>{children}</span>
    </div>
  );
}

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-3xl border border-border/50 bg-surface/60 p-5">
      {title && <h2 className="mb-4 font-display text-sm font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

function DisabledAction({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      disabled
      className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary/15 px-4 py-3 text-sm font-semibold text-primary opacity-60 disabled:cursor-not-allowed"
    >
      <LockKeyhole className="h-4 w-4" />
      {children}
    </button>
  );
}

function EmptyRows({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 px-4 py-7 text-center text-xs leading-relaxed text-muted-foreground">
      <History className="mx-auto mb-3 h-6 w-6 opacity-60" />
      {children}
    </div>
  );
}

function AmountField({ title = "金额", asset = "USDT" }: { title?: string; asset?: string }) {
  return (
    <div className="rounded-2xl bg-background/50 p-4">
      <label className="text-xs text-muted-foreground">{title}</label>
      <div className="mt-3 flex min-w-0 items-center gap-3">
        <input
          aria-label={title}
          disabled
          placeholder="输入金额"
          className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/40"
        />
        <span className="text-sm font-semibold">{asset}</span>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        可用余额 <span className="ml-1">—</span> · 暂未接通
      </p>
    </div>
  );
}

function FeeRows() {
  return (
    <dl className="space-y-3 text-xs">
      {["网络费用", "服务费用", "预计到账"].map((label) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>—</dd>
        </div>
      ))}
    </dl>
  );
}

function AssetTabs({ kind }: { kind: "digital" | "fiat" | "cards" }) {
  const tabs = [
    { key: "digital", to: "/assets/digital", label: "数字资产" },
    { key: "fiat", to: "/assets/fiat", label: "法币钱包" },
    { key: "cards", to: "/assets/cards", label: "卡片资产" },
  ] as const;
  return (
    <div className="mt-5 grid grid-cols-3 rounded-2xl bg-surface/70 p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          className={`rounded-xl px-1 py-3 text-center text-xs font-semibold ${kind === tab.key ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export function PreviewAssetsPage({ kind }: { kind: "digital" | "fiat" | "cards" }) {
  const { session } = useBackendSession();
  const cardPages = useCardListPages(kind === "cards" ? session : null, null);
  const name = { digital: "数字资产", fiat: "法币钱包", cards: "卡片资产" }[kind];
  const Icon = kind === "digital" ? Layers : kind === "fiat" ? Banknote : CreditCard;
  return (
    <Page title="我的资产" subtitle="你的钱包、数字资产与卡片，在这里统一查看。">
      <AssetTabs kind={kind} />
      <section className="mt-5 rounded-3xl bg-gradient-card p-6 shadow-card">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">{name}余额</p>
            <p className="mt-2 font-display text-3xl font-semibold">—</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">当前预览暂未接通余额，不显示金额。</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            to="/deposit"
            className="rounded-2xl bg-primary/10 py-3 text-center text-xs text-primary"
          >
            充值页面 <span className="opacity-60">· 未开放</span>
          </Link>
          <Link
            to="/withdraw"
            className="rounded-2xl bg-surface py-3 text-center text-xs text-muted-foreground"
          >
            提现页面 <span className="opacity-60">· 未开放</span>
          </Link>
        </div>
      </section>
      <PreviewNotice>
        {kind === "cards"
          ? "卡片目录来自当前登录账户的真实记录；卡片余额和交易明细尚未开放。"
          : `当前预览未开放${name}数据，可查看卡片列表和基础详情。`}
      </PreviewNotice>
      <Panel title={kind === "cards" ? "我的卡片" : "资产列表"}>
        {kind === "cards" && cardPages.loading && (
          <p className="py-6 text-center text-xs text-muted-foreground">正在读取我的卡片…</p>
        )}
        {kind === "cards" && cardPages.error && (
          <p role="alert" className="text-xs text-destructive">
            卡片暂时无法读取，请在卡片页手动重试。
          </p>
        )}
        {kind === "cards" &&
          cardPages.cards.map((card) => (
            <Link
              key={card.cardId}
              to="/cards"
              search={{ cardId: card.cardId }}
              className="flex items-center gap-3 border-b border-border/40 py-4 last:border-0"
            >
              <CreditCard className="h-6 w-6 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{card.alias || "FastLink 卡片"}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  尾号 {card.last4 || "未提供"} · {card.currency}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        {kind !== "cards" && (
          <EmptyRows>资产数据暂未接通。这里不会显示示例余额或历史样例。</EmptyRows>
        )}
        {kind === "cards" &&
          !cardPages.loading &&
          !cardPages.error &&
          cardPages.cards.length === 0 && <EmptyRows>当前账户未返回卡片记录。</EmptyRows>}
      </Panel>
      <Panel title="最近交易">
        <EmptyRows>交易记录暂未接通，接通后将在此展示。</EmptyRows>
      </Panel>
      <Link
        to="/cards"
        className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-primary/30 py-3 text-sm text-primary"
      >
        查看卡片列表与基础详情
        <ChevronRight className="h-4 w-4" />
      </Link>
    </Page>
  );
}

export function PreviewHistoryPage() {
  const [filter, setFilter] = useState("全部");
  return (
    <Page title="交易记录" subtitle="查看钱包和卡片的资金动态。">
      <section className="mt-5 rounded-3xl bg-gradient-card p-5">
        <p className="text-xs text-muted-foreground">本月收支</p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          {["收入", "支出"].map((x) => (
            <div key={x}>
              <p className="text-xs text-muted-foreground">{x}</p>
              <p className="mt-2 text-2xl">—</p>
            </div>
          ))}
        </div>
      </section>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {["全部", "充值", "提现", "转账", "卡消费"].map((x) => (
          <button
            type="button"
            key={x}
            onClick={() => setFilter(x)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs ${filter === x ? "bg-primary/15 text-primary" : "bg-surface text-muted-foreground"}`}
          >
            {x}
          </button>
        ))}
      </div>
      <PreviewNotice>
        当前预览暂未开放交易记录。筛选仅切换页面呈现，不会发送交易查询。
      </PreviewNotice>
      <Panel title={filter === "全部" ? "全部交易" : `${filter}记录`}>
        <EmptyRows>暂无可展示的数据，尚未接通不等于余额为零或没有历史交易。</EmptyRows>
      </Panel>
    </Page>
  );
}

export function PreviewKycPage() {
  return (
    <Page title="身份认证" subtitle="完成身份核验，让账户服务更安全。">
      <section className="mt-5 rounded-3xl bg-gradient-card p-6 text-center shadow-card">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-primary">
          <Shield className="h-8 w-8" />
        </span>
        <h2 className="mt-4 font-display text-lg font-semibold">认证状态暂未接通</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          当前不显示已认证、待审核或拒绝等未经核实的状态。
        </p>
      </section>
      <Panel title="认证步骤">
        {[
          { icon: UserRound, label: "基础资料", hint: "个人基本信息" },
          { icon: FileCheck2, label: "证件核验", hint: "证件与身份校验" },
          { icon: Shield, label: "审核结果", hint: "认证进度与结果" },
        ].map(({ icon: Icon, label, hint }, i) => (
          <div key={label} className="flex items-center gap-3 py-4">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">
                {i + 1}. {label}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            </div>
            <span className="text-[10px] text-muted-foreground">暂未开放</span>
          </div>
        ))}
      </Panel>
      <PreviewNotice>
        当前预览未开放身份认证数据、证件上传或审核操作，无需在此输入真实身份资料。
      </PreviewNotice>
      <DisabledAction>认证服务暂未开放</DisabledAction>
    </Page>
  );
}

export function PreviewDepositPage() {
  const [network, setNetwork] = useState("TRC20");
  return (
    <Page title="钱包充值" subtitle="充值至钱包后再按需使用。">
      <div className="mt-5">
        <p className="text-xs text-muted-foreground">充值网络 · 仅页面预览</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["TRC20", "ERC20", "BEP20"].map((x) => (
            <button
              type="button"
              key={x}
              onClick={() => setNetwork(x)}
              className={`rounded-2xl px-2 py-3 text-xs font-semibold ${network === x ? "bg-primary/20 text-primary ring-1 ring-primary/40" : "bg-surface text-muted-foreground"}`}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      <Panel title={`${network} 充值地址`}>
        <div className="grid place-items-center rounded-2xl bg-background/50 py-7 text-muted-foreground">
          <QrCode className="h-20 w-20 opacity-30" />
          <p className="mt-4 text-xs">充值地址与收款码尚未开放</p>
        </div>
        <DisabledAction>暂不可复制充值地址</DisabledAction>
      </Panel>
      <Panel title="费用说明">
        <FeeRows />
      </Panel>
      <PreviewNotice>
        当前预览不接受充值，不展示真实或样例收款地址，请勿向任何预览内容转入资金。
      </PreviewNotice>
    </Page>
  );
}

export function PreviewWithdrawPage() {
  const [network, setNetwork] = useState("TRC20");
  return (
    <Page title="钱包提现" subtitle="选择收款地址、填写金额并确认费用。">
      <div className="mt-5 flex gap-2">
        {["TRC20", "ERC20", "BEP20"].map((x) => (
          <button
            type="button"
            key={x}
            onClick={() => setNetwork(x)}
            className={`flex-1 rounded-2xl py-3 text-xs ${network === x ? "bg-primary/15 text-primary" : "bg-surface text-muted-foreground"}`}
          >
            {x}
          </button>
        ))}
      </div>
      <Panel title="收款地址簿">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{network} 地址</span>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1 text-primary opacity-50"
          >
            <Plus className="h-4 w-4" />
            添加地址
          </button>
        </div>
        <p className="mt-5 rounded-2xl bg-background/40 px-4 py-5 text-xs text-muted-foreground">
          地址簿暂未开放
        </p>
      </Panel>
      <Panel title="提现金额">
        <AmountField />
      </Panel>
      <Panel title="费用明细">
        <FeeRows />
      </Panel>
      <PreviewNotice>
        提现和地址管理尚未开放，当前页面不会收集地址、发送验证码或提交提现。
      </PreviewNotice>
      <DisabledAction>提现暂未开放</DisabledAction>
    </Page>
  );
}

export function PreviewTransferPage() {
  return (
    <Page title="转账" subtitle="向收款账户转入资产，提交前核对收款信息。">
      <Panel title="收款人">
        <label className="text-xs text-muted-foreground">收款账户</label>
        <input
          disabled
          aria-label="收款账户"
          placeholder="手机号、邮箱或账户 ID"
          className="mt-3 w-full rounded-2xl bg-background/50 p-4 text-sm outline-none"
        />
        <p className="mt-3 text-xs text-muted-foreground">收款账户查询暂未开放</p>
      </Panel>
      <Panel title="转账金额">
        <AmountField />
      </Panel>
      <Panel title="转账明细">
        <FeeRows />
      </Panel>
      <PreviewNotice>
        当前仅展示转账页面，未开放收款查询、报价或资金提交，不会创建转账记录。
      </PreviewNotice>
      <DisabledAction>转账暂未开放</DisabledAction>
      <Link to="/history" className="mt-5 block text-center text-xs text-muted-foreground">
        查看交易记录
      </Link>
    </Page>
  );
}

export function PreviewConvertPage() {
  const [swapped, setSwapped] = useState(false);
  return (
    <Page title="资产兑换" subtitle="按报价确认兑换资产与到账金额。">
      <Panel>
        <AmountField title="支付" asset={swapped ? "USD" : "USDT"} />
        <div className="my-3 flex justify-center">
          <button
            type="button"
            aria-label="切换展示币种"
            onClick={() => setSwapped((v) => !v)}
            className="grid h-11 w-11 place-items-center rounded-full bg-primary/15 text-primary"
          >
            <ArrowLeftRight className="h-5 w-5" />
          </button>
        </div>
        <AmountField title="预计收到" asset={swapped ? "USDT" : "USD"} />
        <p className="mt-4 text-xs text-muted-foreground">
          页面币种仅用于展示，未确认任何实际账户或兑换资格。
        </p>
      </Panel>
      <Panel title="兑换信息">
        <dl className="space-y-3 text-xs">
          {["实时汇率", "服务费用", "报价有效期"].map((x) => (
            <div className="flex justify-between" key={x}>
              <dt className="text-muted-foreground">{x}</dt>
              <dd>尚未接通</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <PreviewNotice>当前未开放兑换，不获取合成报价或真实汇率，不展示样例成交结果。</PreviewNotice>
      <DisabledAction>兑换暂未开放</DisabledAction>
    </Page>
  );
}

export function PreviewPayPage() {
  return (
    <Page title="收付款" subtitle="扫码、收款与卡片支付。">
      <section className="mt-5 rounded-3xl bg-gradient-card p-6 shadow-card">
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: ScanLine, label: "扫一扫" },
            { icon: QrCode, label: "收款码" },
          ].map(({ icon: Icon, label }) => (
            <button
              type="button"
              disabled
              key={label}
              className="flex flex-col items-center gap-3 rounded-2xl bg-primary/10 py-6 text-primary opacity-60"
            >
              <Icon className="h-9 w-9" />
              <span className="text-sm font-semibold">{label}</span>
              <span className="text-[10px] text-muted-foreground">暂未开放</span>
            </button>
          ))}
        </div>
      </section>
      <Panel title="支付方式">
        <Link to="/card-pay" className="flex items-center gap-3 py-3">
          <CreditCard className="h-6 w-6 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-semibold">卡片支付</p>
            <p className="mt-1 text-xs text-muted-foreground">查看页面 · 支付未开放</p>
          </div>
          <ChevronRight className="h-4 w-4" />
        </Link>
        <Link to="/merchant-pay" className="flex items-center gap-3 border-t border-border/40 py-3">
          <Smartphone className="h-6 w-6 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-semibold">商户付款</p>
            <p className="mt-1 text-xs text-muted-foreground">查看页面 · 付款未开放</p>
          </div>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </Panel>
      <PreviewNotice>当前预览不会启用摄像头、生成收款码或发起支付。</PreviewNotice>
    </Page>
  );
}

export function PreviewPaymentPage({ card = false }: { card?: boolean }) {
  return (
    <Page
      title={card ? "卡片支付" : "商户付款"}
      subtitle={card ? "选择卡片并确认支付信息。" : "核对商户与订单后确认付款。"}
    >
      <Panel title={card ? "支付卡片" : "商户信息"}>
        {card ? (
          <Link to="/cards" className="flex items-center gap-3 rounded-2xl bg-primary/5 p-4">
            <CreditCard className="h-7 w-7 text-primary" />
            <div className="flex-1">
              <p className="text-sm font-semibold">查看我的卡片</p>
              <p className="mt-1 text-xs text-muted-foreground">卡目录可查看，支付尚未开放</p>
            </div>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl bg-background/40 p-4">
            <Wallet className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm">商户信息尚未接通</p>
              <p className="mt-1 text-xs text-muted-foreground">不展示样例商户或虚构订单</p>
            </div>
          </div>
        )}
      </Panel>
      <Panel title="付款金额">
        <AmountField asset="USD" />
      </Panel>
      <Panel title="订单信息">
        <dl className="space-y-3 text-xs">
          {["订单编号", "付款账户", "支付费用"].map((x) => (
            <div className="flex justify-between" key={x}>
              <dt className="text-muted-foreground">{x}</dt>
              <dd>—</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <PreviewNotice>当前预览不发起扣款、授权或资金预留。</PreviewNotice>
      <DisabledAction>{card ? "卡片支付未开放" : "商户付款未开放"}</DisabledAction>
    </Page>
  );
}

export function PreviewConnectPage() {
  return (
    <Page title="连接账户" subtitle="管理钱包中的外部账户与支付方式。">
      <section className="mt-5 rounded-3xl bg-gradient-card p-6 text-center">
        <Link2 className="mx-auto h-10 w-10 text-primary" />
        <h2 className="mt-4 font-display text-lg font-semibold">让账户连接更简单</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          连接能力尚未开放，当前没有经过核实的外部绑定信息。
        </p>
      </section>
      <Panel title="可连接的账户">
        {[
          { icon: Banknote, name: "银行账户" },
          { icon: Wallet, name: "外部钱包" },
          { icon: CreditCard, name: "银行卡" },
        ].map(({ icon: Icon, name }) => (
          <div
            key={name}
            className="flex items-center gap-3 border-b border-border/40 py-4 last:border-0"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <p className="flex-1 text-sm font-semibold">{name}</p>
            <button
              type="button"
              disabled
              className="rounded-full border border-border px-3 py-1.5 text-[10px] text-muted-foreground"
            >
              暂未开放
            </button>
          </div>
        ))}
      </Panel>
      <PreviewNotice>这里不会读取外部账户、请求授权或保存任何凭据。</PreviewNotice>
    </Page>
  );
}
