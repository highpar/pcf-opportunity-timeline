import {
  OBSERVATION_ENTITY,
  OPPORTUNITY_SET,
  OPPORTUNITY_BIND_NAV,
  F,
  CREATED_BY_NAME_ANNOTATION,
  EventType,
  TimelineEvent,
  BpfStage,
} from "../types";

type WebApi = ComponentFramework.WebApi;

// Schema name of the Environment Variable holding the ordered BPF stage list.
const STAGES_ENV_VAR = "hlbs_TimelineBpfStages";

function toEvent(r: ComponentFramework.WebApi.Entity): TimelineEvent {
  return {
    id: r[F.id] as string,
    name: (r[F.name] as string) ?? "",
    text: (r[F.text] as string) ?? null,
    eventType: (r[F.eventType] as number) as EventType,
    stageName: (r[F.stageName] as string) ?? null,
    previousStageName: (r[F.previousStageName] as string) ?? null,
    createdOn: new Date(r[F.createdOn] as string),
    createdById: (r[F.createdByValue] as string) ?? "",
    createdByName: (r[CREATED_BY_NAME_ANNOTATION] as string) ?? "",
  };
}

// systemuser.entityimage is the platform-resized thumbnail (small, base64),
// ideal for an avatar. Cached per user for the control's lifetime so the
// timeline doesn't refetch the same person on every reload.
const photoCache = new Map<string, string | null>();

/**
 * Resolves a data-URI photo for each distinct creator. Users without a photo,
 * system/flow accounts, or those the caller can't read resolve to no entry —
 * the Avatar then falls back to initials (no emoji).
 */
export async function fetchUserPhotos(
  webAPI: WebApi,
  userIds: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  await Promise.all(
    unique.map(async (id) => {
      if (photoCache.has(id)) {
        const cached = photoCache.get(id);
        if (cached) result.set(id, cached);
        return;
      }
      try {
        const rec = await webAPI.retrieveRecord(
          "systemuser",
          id,
          "?$select=entityimage"
        );
        const img = rec.entityimage as string | undefined;
        const uri = img ? `data:image/jpeg;base64,${img}` : null;
        photoCache.set(id, uri);
        if (uri) result.set(id, uri);
      } catch {
        photoCache.set(id, null);
      }
    })
  );
  return result;
}

/**
 * Authoritative current BPF stage name, read live from the platform.
 *
 * The bound text column is mirrored by a Power Automate flow and lags behind
 * (so at save time it can be empty/stale). The real BPF state, however, is
 * updated synchronously on the Opportunity itself: `stageid` points at the
 * active `processstage`. Reading it here removes the flow-delay dependency,
 * so observations always snapshot the correct, canonical stage name.
 *
 * Returns null if the record isn't in a BPF or stage can't be read — the
 * caller then falls back to the bound field value.
 */
export async function fetchCurrentStageName(
  webAPI: WebApi,
  opportunityId: string
): Promise<string | null> {
  const id = opportunityId.replace(/[{}]/g, "");
  try {
    const opp = await webAPI.retrieveRecord(
      "opportunity",
      id,
      "?$select=stageid"
    );
    const stageId = opp.stageid as string | undefined;
    if (!stageId) return null;
    const stage = await webAPI.retrieveRecord(
      "processstage",
      stageId,
      "?$select=stagename"
    );
    const name = (stage.stagename as string)?.trim();
    return name || null;
  } catch {
    return null;
  }
}

/**
 * All observations + stage transitions for one opportunity, oldest first.
 * Ordering is by createdon so manual notes and transitions interleave correctly.
 */
export async function fetchObservations(
  webAPI: WebApi,
  opportunityId: string
): Promise<TimelineEvent[]> {
  const id = opportunityId.replace(/[{}]/g, "");
  const select = [
    F.id,
    F.name,
    F.text,
    F.eventType,
    F.stageName,
    F.previousStageName,
    F.createdOn,
    F.createdByValue,
  ].join(",");
  const query =
    `?$select=${select}` +
    `&$filter=${F.opportunityValue} eq ${id}` +
    `&$orderby=${F.createdOn} asc`;

  const result = await webAPI.retrieveMultipleRecords(OBSERVATION_ENTITY, query);
  return result.entities.map(toEvent);
}

/**
 * Creates an immutable manual observation snapshotted to the current stage.
 * The record is never updated afterwards (immutability enforced by security role).
 */
export async function createManualObservation(
  webAPI: WebApi,
  opportunityId: string,
  text: string,
  currentStageName: string | null
): Promise<void> {
  const id = opportunityId.replace(/[{}]/g, "");
  const trimmed = text.trim();
  const summary =
    trimmed.length > 100 ? `${trimmed.slice(0, 97)}...` : trimmed || "Observação";

  const record: ComponentFramework.WebApi.Entity = {
    [F.name]: summary,
    [F.text]: trimmed,
    [F.eventType]: EventType.ManualObservation,
    [F.stageName]: currentStageName ?? null,
    [`${OPPORTUNITY_BIND_NAV}@odata.bind`]: `/${OPPORTUNITY_SET}(${id})`,
  };

  await webAPI.createRecord(OBSERVATION_ENTITY, record);
}

/** Parses the env-var payload: accepts ["A","B"] or [{"name":"A","order":1}]. */
function parseStages(raw: string): BpfStage[] {
  const data = JSON.parse(raw) as unknown;
  if (!Array.isArray(data)) return [];
  const stages = data.map((item, i): BpfStage => {
    if (typeof item === "string") return { name: item, order: i + 1 };
    const obj = item as { name?: string; order?: number };
    return { name: obj.name ?? "", order: obj.order ?? i + 1 };
  });
  return stages.filter((s) => s.name).sort((a, b) => a.order - b.order);
}

/**
 * Ordered BPF stage list from the Environment Variable. The platform exposes no
 * reliable stage-order column, so the ordering is maintained in this env var.
 * Returns [] if not configured — caller falls back to deriveStagesFromEvents.
 */
export async function fetchBpfStages(webAPI: WebApi): Promise<BpfStage[]> {
  try {
    const query =
      `?$select=defaultvalue` +
      `&$filter=schemaname eq '${STAGES_ENV_VAR}'` +
      `&$expand=environmentvariabledefinition_environmentvariablevalue($select=value)`;
    const res = await webAPI.retrieveMultipleRecords(
      "environmentvariabledefinition",
      query
    );
    const def = res.entities[0];
    if (!def) return [];
    const values = def.environmentvariabledefinition_environmentvariablevalue as
      | { value: string }[]
      | undefined;
    const raw = values?.[0]?.value ?? (def.defaultvalue as string) ?? "";
    return raw ? parseStages(raw) : [];
  } catch {
    return [];
  }
}

/** Fallback: stages in first-seen order from the events themselves. */
export function deriveStagesFromEvents(events: TimelineEvent[]): BpfStage[] {
  const seen: string[] = [];
  for (const e of events) {
    const n = e.stageName?.trim();
    if (n && !seen.includes(n)) seen.push(n);
  }
  return seen.map((name, i) => ({ name, order: i + 1 }));
}
