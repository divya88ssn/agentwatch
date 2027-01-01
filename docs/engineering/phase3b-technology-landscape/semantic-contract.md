# Technology Landscape semantic data contract (TL02 draft)

The Landscape is an editorial layer over the reviewed Phase 3A evidence, not a new capability taxonomy or source of facts. Source inputs: catalog, taxonomy v2, baseline assessments/coverage, accepted expansion, and existing scoped selector. Use accepted main snapshot `870e5ecefdda5b451d3e8ac2b75a31aecdfaa070` with cumulative composed fingerprint `46daf63209f7ad8aab4f1dfcbfeb1023ec40be37c9c6fd1a0a1d50002a26642a`. Recompute this fingerprint using existing cumulative audit canonical hash recipe. Runtime or build-time verify snapshot identity; if underlying evidence changes, don't silently display obsolete narrative as current. Preserve reviewed findings for revalidation under later approved update; stale/invalid findings suppressed or clearly marked as unavailable pending review without changing authoritative inputs.

## Planned additive stored file `data/technology-landscape.json`

```ts
type RecordRef = { recordId:string; agentId:string; targetId:string; pathKey:string };
type Example = {
  agentId:string; categoryId:string;
  how:string; limitations:string;
  refs:RecordRef[];
};
type Finding = {
  id:string; domainId:string; relatedDomainIds:string[];
  headline:string; enabledBehavior:string; significance:string; contrast:string;
  interpretation:'direct-paraphrase'|'bounded-synthesis';
  limitations:string;
  examples:Example[];
  reviewedAt:string; reviewRef:string; reviewStatus:'reviewed'|'pending';
};
type LandscapeDataset = {
  schemaVersion:1; baselineCommit:string; composedFingerprint:string;
  findings:Finding[];
};
```

Use strings as concise prose, not HTML. Example mechanism and restrictions must be supported by its references. `RecordRef` points to one accepted record by exact ID, agent, granular leaf and original pathKey; resolver verifies scope and identity, and resolves exact scoped selector path key for deep link. No duplicated scope or source facts: derive scope, mode, lifecycle, evidence quality, record checkedAt and original URLs from the source record at display. Only positive released or beta-preview material paths that still appear in the selector's current applicable evidence (exact modeDetail.recordIds membership, path status documented/conditional/preview, freshness recorded, applicability not filtered or matched) may support *enabled now or preview* claims; label preview and conditional/prerequisite claims visibly. Do not use planned/unknown/withdrawn/conflicting/no qualifying records to establish present behavior. No unverified→unsupported, no history inferred from current. Cross-domain uses explicit relatedDomainIds and granular refs; components don't establish end-to-end integration. Named examples may be one or more categories: do not fabricate a third example to make a contrast symmetric; distinguish named examples from category inference. One source check does not establish universal category behavior.

Reviewer supplies reviewedAt/reviewRef and disposition only after independent review; authors submit pending candidates; publishing rejects pending. Resolve exact source against existing catalog/selector evidence contract, no copied authoritative facts. Corpus is small; all 252 agent-domain rows derived in memory from 1176 unique leaf cells, not duplicative metadata. Each lane can have `{findings,coverage}` candidate packet covering its four domains; coverage derived from existing selector/cells, explicitly reconcile all agents and domains, reviewed vs material vs qualifying currently released/preview vs no material. Coordinator merges reviewed findings. No additional official sources or refresh schedule.

UI contract: default cross-category readable takeaways and outcome cards. Use `findings` in curated order (Automation scheduling comprehension case prominent); domain sections may be expanded, with insufficiency where no supported interpretation exists. Category/agent named examples and concise contrasts, limitations, evidence progressive disclosure. All categories and domains accessible even when no finding. The front-end receives the accepted evidence context as props, computes projection using shared selector and renders real reviewed data; source link/deep-link derived from exact record identity and scope, no unvalidated URLs. Existing routes/sidebar immutable. A new tab/landscape route permitted. No scoring, raw support table foreground or external network/model.

Contract checks before completion: author schema review, independent semantic pilot (scheduling), structural validation including tampered refs, missing review, mismatched category/domain/path/lifecycle/active assessment, fingerprint change and duplicate IDs. Preserve exact current coverage denominator and positive released/preview versus material distinctions. Test scope-specific path keys rather than comparing only raw pathKey.