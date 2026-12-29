import { afterEach, expect, it } from "bun:test";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { WalletAuthForm } from "./WalletAuthForm";
import { WalletSessionActions } from "./WalletSessionActions";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
let tree: ReactTestRenderer | null = null;
afterEach(async () => {
  if (tree) await act(async () => tree!.unmount());
  tree = null;
});
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
async function mount(element: React.ReactElement) {
  await act(async () => {
    tree = create(element);
    await flush();
  });
}
async function fill(name: string, value: string) {
  await act(async () => tree!.root.findByProps({ name }).props.onChange({ target: { value } }));
}
async function submit() {
  await act(async () => {
    tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
    await flush();
  });
}
async function credentials() {
  await fill("tenantId", " tenant-A ");
  await fill("email", "USER@example.invalid");
  await fill("password", "test-only-password");
}
function button(label: string) {
  return tree!.root.findAllByType("button").find((node) => node.children.includes(label))!;
}
it("denies registration in preview and programmatic login when policy denies it", async () => {
  let calls = 0;
  await mount(
    <WalletAuthForm
      loginAllowed={false}
      registrationAllowed={false}
      authenticate={async () => {
        calls++;
      }}
      onAuthenticated={() => {
        throw Error("unexpected navigation");
      }}
    />,
  );
  expect(button("注册")).toBeUndefined();
  await credentials();
  await submit();
  expect(calls).toBe(0);
  expect(tree!.root.findByProps({ role: "alert" }).children.join("")).toContain("未开放");
});
it("validates confirmation then registers with normalized identity and exact password", async () => {
  const calls: unknown[] = [];
  let completed = 0;
  await mount(
    <WalletAuthForm
      loginAllowed
      registrationAllowed
      authenticate={async (input, mode) => {
        calls.push({ input, mode });
      }}
      onAuthenticated={() => {
        completed++;
      }}
    />,
  );
  await act(async () => button("注册").props.onClick());
  await credentials();
  await fill("confirmation", "different-password");
  await submit();
  expect(calls).toHaveLength(0);
  await fill("confirmation", "test-only-password");
  await submit();
  expect(calls).toEqual([
    {
      input: {
        tenantId: "tenant-A",
        email: "user@example.invalid",
        password: "test-only-password",
      },
      mode: "register",
    },
  ]);
  expect(completed).toBe(1);
  expect(tree!.root.findByProps({ name: "password" }).props.value).toBe("");
});
it("rejects malformed tenant and short password without a request", async () => {
  let calls = 0;
  await mount(
    <WalletAuthForm
      loginAllowed
      registrationAllowed
      authenticate={async () => {
        calls++;
      }}
      onAuthenticated={() => {}}
    />,
  );
  await credentials();
  await fill("tenantId", "../other");
  await submit();
  await fill("tenantId", "tenant-A");
  await fill("password", "short");
  await submit();
  expect(calls).toBe(0);
});
it("deduplicates simultaneous submissions and hides raw backend errors", async () => {
  let reject!: (reason: Error) => void;
  let calls = 0;
  const pending = new Promise<void>((_, fail) => {
    reject = fail;
  });
  await mount(
    <WalletAuthForm
      loginAllowed
      registrationAllowed={false}
      authenticate={async () => {
        calls++;
        await pending;
      }}
      onAuthenticated={() => {}}
    />,
  );
  await credentials();
  await act(async () => {
    const send = tree!.root.findByType("form").props.onSubmit;
    send({ preventDefault() {} });
    send({ preventDefault() {} });
    await flush();
  });
  expect(calls).toBe(1);
  await act(async () => {
    reject(new Error("private backend details"));
    await flush();
  });
  expect(JSON.stringify(tree!.toJSON())).not.toContain("private backend details");
  expect(tree!.root.findByProps({ name: "password" }).props.value).toBe("");
  expect(button("安全登录").props.disabled).toBe(false);
});
it("does not navigate on a response after unmount", async () => {
  let resolve!: () => void;
  let navigated = false;
  const pending = new Promise<void>((done) => {
    resolve = done;
  });
  await mount(
    <WalletAuthForm
      loginAllowed
      registrationAllowed={false}
      authenticate={() => pending}
      onAuthenticated={() => {
        navigated = true;
      }}
    />,
  );
  await credentials();
  await submit();
  await act(async () => tree!.unmount());
  tree = null;
  await act(async () => {
    resolve();
    await flush();
  });
  expect(navigated).toBe(false);
});
it("refreshes once and prevents duplicate session actions", async () => {
  let resolve!: () => void;
  let calls = 0;
  const pending = new Promise<void>((done) => {
    resolve = done;
  });
  await mount(
    <WalletSessionActions
      signedIn
      refresh={async () => {
        calls++;
        await pending;
      }}
      disconnect={async () => {
        throw Error("unexpected logout");
      }}
      onSignedOut={() => {}}
    />,
  );
  await act(async () => {
    button("更新登录会话").props.onClick();
    button("更新登录会话").props.onClick();
    await flush();
  });
  expect(calls).toBe(1);
  await act(async () => {
    resolve();
    await flush();
  });
  expect(tree!.root.findByProps({ role: "status" }).children.join("")).toContain("已更新");
});
it("reports unconfirmed server logout without retry or false success", async () => {
  let calls = 0;
  let navigated = 0;
  await mount(
    <WalletSessionActions
      signedIn
      refresh={async () => {}}
      disconnect={async () => {
        calls++;
        throw Error("private error");
      }}
      onSignedOut={() => {
        navigated++;
      }}
    />,
  );
  await act(async () => {
    button("退出登录").props.onClick();
    await flush();
  });
  expect(calls).toBe(1);
  expect(navigated).toBe(0);
  const output = JSON.stringify(tree!.toJSON());
  expect(output).toContain("服务端注销未确认");
  expect(output).not.toContain("private error");
});
it("navigates after logout and blocks signed-out actions", async () => {
  let calls = 0;
  let navigated = 0;
  const props = {
    refresh: async () => {},
    disconnect: async () => {
      calls++;
    },
    onSignedOut: () => {
      navigated++;
    },
  };
  await mount(<WalletSessionActions signedIn {...props} />);
  await act(async () => {
    button("退出登录").props.onClick();
    await flush();
  });
  expect(calls).toBe(1);
  expect(navigated).toBe(1);
  await act(async () => tree!.update(<WalletSessionActions signedIn={false} {...props} />));
  await act(async () => button("退出登录").props.onClick());
  expect(calls).toBe(1);
});
