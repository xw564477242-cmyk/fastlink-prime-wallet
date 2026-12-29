import {describe,it,expect} from "bun:test";
import {normalizeCardTransactionResponse as page,normalizeCardTransactionDetailResponse as detail} from "./wallet/src/lib/backend-api";
const c="b10_card_A_20261017",r={id:"b10_card_tx_A_20261017",status:"DECLINED",amountMinor:"100",authorizedAmountMinor:"0",clearedAmountMinor:"0",settledAmountMinor:"0",reversedAmountMinor:"0",refundedAmountMinor:"0",currency:"USD",traceId:"b10-display-A",merchantName:"B10 SYNTHETIC",merchantCategory:null,occurredAt:"2026-10-17T00:00:00.000Z"};
const scoped={...r,cardId:c,cardType:"VIRTUAL"};const raw=(row:unknown)=>JSON.stringify({transactions:[row],nextCursor:null});
describe("B10 selected-card response contract",()=>{
 it("accepts exact actual backend shape bound to selected card",()=>expect(page(raw(scoped),25,undefined,c).transactions[0].id).toBe(r.id));
 it("rejects another card",()=>expect(()=>page(raw({...scoped,cardId:"b10_card_B_20261017"}),25,undefined,c)).toThrow());
 it("rejects missing trusted selection",()=>expect(()=>page(raw(scoped))).toThrow());
 it("rejects unknown type and extra field",()=>{expect(()=>page(raw({...scoped,cardType:"ANY"}),25,undefined,c)).toThrow();expect(()=>page(raw({...scoped,secret:"x"}),25,undefined,c)).toThrow()});
 it("retains exact old public shape",()=>expect(page(raw(r)).transactions).toHaveLength(1));
 it("validates detail against same selected card",()=>expect(detail(JSON.stringify(scoped),{cardId:c,transactionId:r.id,currency:"USD",occurredAt:r.occurredAt}).id).toBe(r.id));
 it("rejects wrong card detail",()=>expect(()=>detail(JSON.stringify({...scoped,cardId:"b10_card_B_20261017"}),{cardId:c,transactionId:r.id,currency:"USD",occurredAt:r.occurredAt})).toThrow());
});
