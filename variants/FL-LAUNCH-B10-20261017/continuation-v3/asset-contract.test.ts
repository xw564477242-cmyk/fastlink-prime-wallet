import {describe,it,expect} from "bun:test";
import {normalizeWalletAssetCatalogResponse as parse} from "./wallet/src/lib/backend-api";
const items=[{assetId:"flp_asset_usd",assetCode:"USD",assetClass:"FIAT"},{assetId:"flp_asset_usdt",assetCode:"USDT",assetClass:"DIGITAL"}];
const raw=(v:unknown=items,environment="TEST")=>JSON.stringify({environment,items:v});
describe("B10 actual catalog parser alignment",()=>{
 it("accepts exact backend assetId and retains safe public projection",()=>expect(parse(raw(),"TEST").items).toEqual(items.map(({assetCode,assetClass})=>({assetCode,assetClass}))));
 it("retains the exact legacy shape",()=>expect(parse(raw(items.map(({assetCode,assetClass})=>({assetCode,assetClass}))),"TEST").items).toHaveLength(2));
 it("rejects mismatched identity",()=>expect(()=>parse(raw([{...items[0],assetId:"flp_asset_eur"}]),"TEST")).toThrow());
 it("rejects unknown fields",()=>expect(()=>parse(raw([{...items[0],icon:"x"}]),"TEST")).toThrow());
 it("rejects wrong type",()=>expect(()=>parse(raw([{...items[0],assetId:7}]),"TEST")).toThrow());
 it("rejects duplicate keys",()=>expect(()=>parse('{"environment":"TEST","items":[{"assetId":"flp_asset_usd","assetId":"flp_asset_usd","assetCode":"USD","assetClass":"FIAT"}]}',"TEST")).toThrow());
 it("rejects unsorted items",()=>expect(()=>parse(raw([...items].reverse()),"TEST")).toThrow());
 it("rejects wrong environment",()=>expect(()=>parse(raw(items,"SANDBOX"),"TEST")).toThrow());
 it("rejects byte overflow",()=>expect(()=>parse(" ".repeat(4097),"TEST")).toThrow());
});
