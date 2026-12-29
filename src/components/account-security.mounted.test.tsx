import { afterEach, expect, it, mock } from "bun:test";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import type { BackendSession } from "../lib/backend-api";
import type { AccountProfile } from "../lib/account-security-contract";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super("safe unit error");
  }
}
const deferred = <T,>() => {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
let reads: Array<{
  scope: BackendSession;
  signal: AbortSignal;
  task: ReturnType<typeof deferred<AccountProfile>>;
}> = [];
let writes: Array<{
  scope: BackendSession;
  signal: AbortSignal;
  task: ReturnType<typeof deferred<AccountProfile>>;
}> = [];
let requestFailure: unknown = null,
  requests = 0;
mock.module("../lib/backend-api", () => ({
  BackendApiError: ApiFailure,
  backendAccountSecurityApi: {
    profile: (scope: BackendSession, signal: AbortSignal) => {
      const task = deferred<AccountProfile>();
      reads.push({ scope, signal, task });
      return task.promise;
    },
    updateProfile: (
      scope: BackendSession,
      _input: unknown,
      _version: number,
      signal: AbortSignal,
    ) => {
      const task = deferred<AccountProfile>();
      writes.push({ scope, signal, task });
      return task.promise;
    },
    requestReset: async () => {
      requests++;
      if (requestFailure) throw requestFailure;
    },
    confirmReset: async () => {},
  },
}));
const { AccountProfileEditor } = await import("./AccountProfileEditor");
const { PasswordRecoveryForm } = await import("./PasswordRecoveryForm");
const session = (id = "A"): BackendSession => ({
  actorId: "actor-" + id,
  customerId: "customer-" + id,
  tenantId: "tenant-" + id,
  environment: "TEST",
  expiresAt: "2099-01-01T00:00:00Z",
});
const value = (s: BackendSession): AccountProfile => ({
  customerId: s.customerId,
  tenantId: s.tenantId,
  environment: "TEST",
  displayName: "Name-" + s.customerId,
  firstName: null,
  lastName: null,
  emailMasked: "a***@example.com",
  emailVerification: "UNKNOWN",
  phoneVerification: "NOT_AVAILABLE",
  version: 1,
  editableFields: ["displayName"],
});
let tree: ReactTestRenderer | null = null;
afterEach(async () => {
  if (tree) await act(async () => tree!.unmount());
  tree = null;
  reads = [];
  writes = [];
  requests = 0;
  requestFailure = null;
});
const text = () => JSON.stringify(tree?.toJSON());
async function mount(
  s: BackendSession,
  onUnauthorized: (session: BackendSession) => void = () => {},
) {
  await act(async () => {
    tree = create(<AccountProfileEditor session={s} onUnauthorized={onUnauthorized} />);
  });
}
async function resolve(index = 0, version = 1) {
  await act(async () => reads[index].task.resolve({ ...value(reads[index].scope), version }));
}
it("hides A data on B or a same-value replacement session and aborts previous reads", async () => {
  const a = session();
  await mount(a);
  await resolve();
  expect(text()).toContain("Name-customer-A");
  const staleSave = tree!.root.findByType("form").props.onSubmit;
  const same = { ...a };
  await act(async () =>
    tree!.update(<AccountProfileEditor session={same} onUnauthorized={() => {}} />),
  );
  expect(text()).not.toContain("Name-customer-A");
  expect(reads[0].signal.aborted).toBe(true);
  await act(async () => {
    void staleSave({ preventDefault() {} });
  });
  expect(writes.length).toBe(0);
  const b = session("B");
  await act(async () =>
    tree!.update(<AccountProfileEditor session={b} onUnauthorized={() => {}} />),
  );
  expect(reads[1].signal.aborted).toBe(true);
  await act(async () => reads[1].task.resolve(value(a)));
  expect(text()).not.toContain("Name-customer-A");
  await resolve(2);
  expect(text()).toContain("Name-customer-B");
});
it("aborts a pending save on session switch and ignores its late response without re-reading A", async () => {
  const a = session();
  await mount(a);
  await resolve();
  await act(async () => {
    void tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
  });
  expect(writes.length).toBe(1);
  const b = session("B");
  await act(async () =>
    tree!.update(<AccountProfileEditor session={b} onUnauthorized={() => {}} />),
  );
  expect(writes[0].signal.aborted).toBe(true);
  const count = reads.length;
  await act(async () => writes[0].task.resolve(value(a)));
  expect(reads.length).toBe(count);
  expect(text()).not.toContain("Name-customer-A");
});
it("clears private cached fields on 401 and 403, invalidating only the captured 401 session", async () => {
  for (const status of [401, 403]) {
    const s = session();
    const invalidations: BackendSession[] = [];
    await mount(s, (x) => invalidations.push(x));
    await resolve();
    await act(async () => {
      void tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
    });
    await act(async () => writes.at(-1)!.task.reject(new ApiFailure(status)));
    expect(text()).not.toContain("Name-customer-A");
    expect(invalidations.length).toBe(status === 401 ? 1 : 0);
    await act(async () => tree!.unmount());
    tree = null;
    reads = [];
    writes = [];
  }
});
it("deduplicates retry clicks and aborts the active retry on unmount", async () => {
  const s = session();
  await mount(s);
  await resolve();
  const retry = tree!.root
    .findAllByType("button")
    .find((x) => x.children.includes("重新读取资料"))!;
  await act(async () => {
    retry.props.onClick();
    retry.props.onClick();
  });
  expect(reads.length).toBe(2);
  await act(async () => tree!.unmount());
  tree = null;
  expect(reads[1].signal.aborted).toBe(true);
});
it("does not claim a local optimistic save before persisted readback completes", async () => {
  const s = session();
  await mount(s);
  await resolve();
  await act(async () => {
    void tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
  });
  await act(async () => writes[0].task.resolve({ ...value(s), version: 2 }));
  expect(reads.length).toBe(2);
  expect(text()).not.toContain("资料已保存并重新读取");
  await resolve(1, 2);
  expect(text()).toContain("资料已保存并重新读取");
});
it("does not claim saved when the backend acknowledges the old version", async () => {
  const s = session();
  await mount(s);
  await resolve();
  await act(async () => {
    void tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
  });
  await act(async () => writes[0].task.resolve(value(s)));
  expect(reads.length).toBe(1);
  expect(text()).not.toContain("资料已保存并重新读取");
  expect(text()).toContain("资料读写未确认");
});
it("recovery shows safe rate-limit and disabled-service statuses without a contact-existence message", async () => {
  requestFailure = new ApiFailure(429, "AUTH_RATE_LIMITED");
  await act(async () => {
    tree = create(<PasswordRecoveryForm onBack={() => {}} onComplete={() => {}} />);
  });
  await act(async () => {
    const inputs = tree!.root.findAllByType("input");
    inputs[0].props.onChange({ target: { value: "tenant-A" } });
    inputs[1].props.onChange({ target: { value: "unit@example.com" } });
  });
  await act(async () => tree!.root.findByType("form").props.onSubmit({ preventDefault() {} }));
  expect(text()).toContain("退避时间");
  requestFailure = new ApiFailure(503, "AUTH_SECURITY_NOT_ENABLED");
  await act(async () => tree!.root.findByType("form").props.onSubmit({ preventDefault() {} }));
  expect(text()).toContain("恢复服务尚未开放");
  expect(requests).toBe(2);
});
