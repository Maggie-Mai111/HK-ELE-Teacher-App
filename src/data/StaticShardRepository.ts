import { oneEdit } from "../services/searchSuggestions";
import { inCoverageFamily } from "../services/coverageLists";
import coverageRelease from "../config/coverageLists.json";
import { teacherUseResult } from "../services/teacherUsePolicy";
import type { TokenOccurrence } from "../domain/contracts";
import type {
  BrowsePage,
  BrowseScope,
  BrowseRequest,
  FamilyDetail,
  FamilyRecord,
  FormRecord,
  HkeleRepository,
  DataMode,
  ResolvedOccurrence,
  SearchFamilyOwner,
  SurfaceSearchResult,
  WordFormFrequencies,
} from "../domain/hkele";
import { inflateRecord, loadGzipJson } from "./gzipJson";
import { registeredGrammaticalRelation } from "../services/grammaticalRelationService";
import { teacherFamilyRecord, teacherFormRecord } from "../services/externalLevelPresentation";
import { offlineSessionIsInstalled } from "../services/offline/offlineSession";

interface StaticManifest {
  api_version: string;
  chunk_size: number;
  detail_buckets: number;
  browse_fields: string[];
  family_fields: string[];
  form_fields: string[];
  browse: Record<string, Record<string, { total_items: number; available_items: number }>>;
  special_surfaces: Record<string, unknown[]>;
  pronoun_surfaces?: Record<string, {family:unknown[];form:unknown[]}>;
  identity_exceptions: Record<string, { teacher_display: string; current_classification: string }>;
  metadata: Record<string, string>;
}

interface FullAiProjection {
  schemaVersion: string;
  apiVersion: string;
  sourceResultEntrySha256: string;
  familyCount: number;
  fields: string[];
  rows: unknown[][];
  cpb100FamilyKeys: string[];
}

type SearchRow = [
  number,
  Array<[unknown[], string[], string[], unknown[] | null]>,
  Array<[unknown[], string[], string[], unknown[] | null]>,
];

const normalize = (value: string) => value.normalize("NFKC").trim().toLocaleLowerCase();

function contextFor(text: string, occurrence: TokenOccurrence, radius = 36): string {
  const start = Math.max(0, occurrence.startOffset - radius);
  const end = Math.min(text.length, occurrence.endOffset + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export class StaticShardRepository implements HkeleRepository {
  private readonly cache = new Map<string, Promise<unknown>>();

  constructor(
    private readonly baseUrl = "/hkele-data",
    private readonly sourceMode: Exclude<DataMode, "bundled-reference"> = "remote-full",
  ) {}

  getDataMode(): Exclude<DataMode, "bundled-reference"> {
    return this.sourceMode === "remote-full" && offlineSessionIsInstalled()
      ? "installed-full"
      : this.sourceMode;
  }

  private url(path: string): string {
    return `${this.baseUrl.replace(/\/$/, "")}/${path}`;
  }

  private load<T>(path: string): Promise<T> {
    const existing = this.cache.get(path);
    if (existing) return existing as Promise<T>;
    const request = loadGzipJson<T>(this.url(path)).catch((error: unknown) => {
      this.cache.delete(path);
      throw error;
    });
    this.cache.set(path, request);
    return request;
  }

  async getDataVersion(): Promise<string> {
    return (await this.manifest()).metadata.data_version || "2026-09-14-package67-v1";
  }

  private manifest(): Promise<StaticManifest> {
    return this.load<StaticManifest>("manifest.json.gz");
  }

  async browse(request: BrowseRequest): Promise<BrowsePage> {
    const manifest = await this.manifest();
    if (request.scope === "core98") {
      const rows=await this.aiFilterFamilies("core98");
      const field=request.sort==="az"?"display_family":request.sort==="hk"?"current_hk_frequency_rank":"overall_frequency_order";
      rows.sort((a,b)=>a[field]==null?b[field]==null?a.baseword_key.localeCompare(b.baseword_key):1:b[field]==null?-1:typeof a[field]==="string"?String(a[field]).localeCompare(String(b[field]),"en"):Number(a[field])-Number(b[field])||a.baseword_key.localeCompare(b.baseword_key));
      const start=(request.page-1)*request.pageSize;
      return {...request,totalItems:rows.length,availableItems:rows.length,sourceMode:this.getDataMode(),families:rows.slice(start,start+request.pageSize)};
    }
    if (request.scope === "core95") {
      if (manifest.metadata.data_version !== coverageRelease.dataVersion) throw new Error("Please update the offline word data.");
      const rows = await this.load<unknown[][]>(`coverage-lists/${coverageRelease.version}/${request.sort}.json.gz`);
      const size=coverageRelease.wordLists["95"].families;
      if (rows.length !== size) throw new Error("Please update the offline word data.");
      const start = (request.page - 1) * request.pageSize;
      return {...request, totalItems:size, availableItems:size, sourceMode:this.getDataMode(), families:rows.slice(start,start+request.pageSize).map(row=>teacherFamilyRecord(inflateRecord<FamilyRecord>(manifest.browse_fields,row)))};
    }
    const info = manifest.browse[request.scope]?.[request.sort];
    if (!info) throw new Error("Unsupported Find words selection");
    const start = (request.page - 1) * request.pageSize;
    const stop = Math.min(start + request.pageSize, info.available_items);
    const families: FamilyRecord[] = [];
    if (start < stop) {
      const firstChunk = Math.floor(start / manifest.chunk_size);
      const lastChunk = Math.floor((stop - 1) / manifest.chunk_size);
      for (let index = firstChunk; index <= lastChunk; index += 1) {
        const rows = await this.load<unknown[][]>(
          `browse/${request.scope}/${request.sort}/${String(index).padStart(4, "0")}.json.gz`,
        );
        const from = index === firstChunk ? start % manifest.chunk_size : 0;
        const to = index === lastChunk ? ((stop - 1) % manifest.chunk_size) + 1 : rows.length;
        families.push(
          ...rows
            .slice(from, to)
            .map((row) =>
              teacherFamilyRecord(inflateRecord<FamilyRecord>(manifest.browse_fields, row)),
            ),
        );
      }
    }
    return {
      scope: request.scope,
      sort: request.sort,
      page: request.page,
      pageSize: request.pageSize,
      totalItems: info.total_items,
      availableItems: info.available_items,
      families,
      sourceMode: this.getDataMode(),
    };
  }

  private async fullAiProjection(): Promise<FullAiProjection> {
    const [manifest, projection] = await Promise.all([
      this.manifest(),
      this.load<FullAiProjection>("ai_full_projection.json.gz"),
    ]);
    if (
      projection.schemaVersion !== "HK_ELE_AI_FULL_PROJECTION_V1" ||
      projection.apiVersion !== manifest.api_version ||
      projection.sourceResultEntrySha256 !==
        manifest.metadata.final_candidate_result_entry_sha256 ||
      projection.familyCount !== manifest.browse.full?.overall?.available_items ||
      projection.rows.length !== projection.familyCount
    ) {
      this.cache.delete("ai_full_projection.json.gz");
      throw new Error("The full AI projection does not match this database release.");
    }
    return projection;
  }

  async aiFilterFamilies(scope: BrowseScope = "broader"): Promise<FamilyRecord[]> {
    if (scope === "full") {
      const projection = await this.fullAiProjection();
      return projection.rows.map((row) =>
        teacherFamilyRecord(inflateRecord<FamilyRecord>(projection.fields, row)),
      );
    }
    // Both scopes use the same form-enriched generation, including pinned offline releases.
    const projection = await this.fullAiProjection();
    const keyIndex=projection.fields.indexOf("baseword_key");
    return projection.rows
      .filter(row=>scope!=="core98"||inCoverageFamily({baseword_key:String(row[keyIndex]),candidate_member:0,overall_frequency_order:null},"98","all"))
      .map((row) => teacherFamilyRecord(inflateRecord<FamilyRecord>(projection.fields, row)))
      .filter((family) => inCoverageFamily(family, scope === "core98" ? "98" : scope === "core95" ? "95" : "90","all"));
  }

  async aiFilterCpbFamilyKeys(): Promise<ReadonlySet<string>> {
    return new Set((await this.fullAiProjection()).cpb100FamilyKeys);
  }

  private fnvBucket(value: string, count: number): number {
    let hash = 2166136261;
    for (const byte of new TextEncoder().encode(value)) {
      hash ^= byte;
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash % count;
  }

  async getFamily(basewordKey: string): Promise<FamilyDetail> {
    const manifest = await this.manifest();
    const normalized = basewordKey;
    const bucket = String(this.fnvBucket(normalized, manifest.detail_buckets)).padStart(3, "0");
    const values = await this.load<Record<string, [unknown[], unknown[][]]>>(
      `detail/${bucket}.json.gz`,
    );
    const record = values[normalized];
    if (!record) throw new Error("No current family record");
    return {
      family: teacherFamilyRecord(inflateRecord<FamilyRecord>(manifest.family_fields, record[0])),
      forms: record[1].map((row) =>
        teacherFormRecord(inflateRecord<FormRecord>(manifest.form_fields, row)),
      ),
    };
  }

  async getWordFormFrequencies(basewordKey: string): Promise<WordFormFrequencies> {
    const version = "spelling-frequency-20261105-v1";
    const normalized = basewordKey;
    const bucket = String(this.fnvBucket(normalized, 128)).padStart(3, "0");
    const [manifest, data] = await Promise.all([
      this.manifest(),
      this.load<{
        dataVersion: string;
        version: string;
        families: Record<string, WordFormFrequencies>;
      }>(`word-frequency/${version}/${bucket}.json.gz`),
    ]);
    if (data.version !== version || data.dataVersion !== manifest.metadata.data_version) {
      this.cache.delete(`word-frequency/${version}/${bucket}.json.gz`);
      throw new Error("The word frequencies do not match this database.");
    }
    return data.families[normalized] ?? {};
  }

  private searchBucket(value: string): string {
    const first = value.slice(0, 1);
    return /^[a-z0-9]$/.test(first) ? first : "_other";
  }

  private expandOwners(
    manifest: StaticManifest,
    rows: Array<[unknown[], string[], string[], unknown[] | null]> = [],
  ): SearchFamilyOwner[] {
    return rows.map((row) => {
      const family = teacherFamilyRecord(
        inflateRecord<FamilyRecord>(manifest.family_fields, row[0]),
      );
      return {
        ...family,
        blocked: family.display_blocked === true || family.display_blocked === 1,
        match_classes: row[1] ?? [],
        matched_forms: row[2] ?? [],
        matched_form_evidence: row[3]
          ? teacherFormRecord(inflateRecord<FormRecord>(manifest.form_fields, row[3]))
          : null,
      };
    });
  }

  private blocked(
    submittedQuery: string,
    normalizedQuery: string,
    teacherDisplay: string,
    currentClassification: string,
  ): SurfaceSearchResult {
    return {
      status: "BLOCKED",
      submittedQuery,
      normalizedQuery,
      bestPriority: null,
      bestOwnerCount: 0,
      owners: [],
      alternatives: [],
      identityException: { teacherDisplay, currentClassification },
      dataMode: this.getDataMode(),
    };
  }

  async suggestWords(submitted: string): Promise<string[]> {
    const query = normalize(submitted);
    if (!/^[a-z]{4,24}$/.test(query)) return [];
    const bucket = await this.load<Record<string, SearchRow>>(`search/${this.searchBucket(query)}.json.gz`);
    const candidates = Object.keys(bucket).filter(word => /^[a-z]+$/.test(word) && oneEdit(query, word));
    const matches = await Promise.all(candidates.map(async word => {
      const found = await this.searchSurface(word);
      const owners = found.owners.filter(owner => !owner.blocked && owner.matched_form_evidence);
      return owners.length ? {word, rank: Math.min(...owners.map(owner => owner.overall_frequency_order || Infinity))} : null;
    }));
    return matches.filter((item): item is {word: string; rank: number} => item !== null)
      .sort((a, b) => a.rank - b.rank || a.word.localeCompare(b.word)).slice(0, 3).map(item => item.word);
  }
  async searchSurface(submittedQuery: string): Promise<SurfaceSearchResult> {
    const manifest = await this.manifest();
    const normalizedQuery = normalize(submittedQuery);
    const empty = {
      submittedQuery,
      normalizedQuery,
      bestPriority: null,
      bestOwnerCount: 0,
      owners: [] as SearchFamilyOwner[],
      alternatives: [] as SearchFamilyOwner[],
      identityException: null,
      dataMode: this.getDataMode(),
    };
    if (!normalizedQuery) return { status: "UNMATCHED", ...empty };
    const grammaticalRelation = registeredGrammaticalRelation(submittedQuery);
    if (grammaticalRelation) {
      return {
        status: "REGISTERED_GRAMMATICAL_RELATION",
        ...empty,
        grammaticalRelation,
      };
    }
    if (submittedQuery === "US") {
      return this.blocked(
        submittedQuery,
        normalizedQuery,
        "US requires contextual classification and is not counted as the pronoun us.",
        "COUNTRY_ABBREVIATION_OR_OTHER_CONTEXT_REQUIRED",
      );
    }
    if (!manifest.metadata.complete_lexical_relations && normalizedQuery === "does") {
      return this.blocked(
        submittedQuery,
        normalizedQuery,
        "does requires contextual classification and is retained for review here.",
        "CONTEXT_REQUIRED_DO_VERB_OR_DOE_PLURAL",
      );
    }
    const pronounKey=submittedQuery.normalize("NFKC").trim();
    const pronoun=Object.hasOwn(manifest.pronoun_surfaces ?? {},pronounKey) ? manifest.pronoun_surfaces?.[pronounKey] : undefined;
    if(pronoun){
      const owner=this.expandOwners(manifest,[[pronoun.family,["REGISTERED_PRONOUN_USE"],[submittedQuery],pronoun.form]])[0]!;
      return {status:"RESOLVED",...empty,bestPriority:0,bestOwnerCount:1,owners:[owner]};
    }
    const special = Object.hasOwn(manifest.special_surfaces,normalizedQuery) ? manifest.special_surfaces[normalizedQuery] : undefined;
    if (special) {
      const owner = inflateRecord<FamilyRecord>(
        manifest.family_fields,
        special,
      ) as SearchFamilyOwner;
      owner.blocked = false;
      owner.match_classes = ["FINAL_CANDIDATE_SURFACE_ONLY"];
      owner.matched_forms = [submittedQuery];
      return { status: "RESOLVED", ...empty, bestPriority: 0, bestOwnerCount: 1, owners: [owner] };
    }
    const bucket = await this.load<Record<string, SearchRow>>(
      `search/${this.searchBucket(normalizedQuery)}.json.gz`,
    );
    const record = Object.hasOwn(bucket,normalizedQuery) ? bucket[normalizedQuery] : undefined;
    if (!record) {
      const exception = manifest.identity_exceptions[normalizedQuery];
      return {
        status: "UNMATCHED",
        ...empty,
        identityException: exception
          ? {
              teacherDisplay: exception.teacher_display,
              currentClassification: exception.current_classification,
            }
          : null,
      };
    }
    const alignOwners = async (rows: SearchFamilyOwner[]) =>
      Promise.all(
        rows.map(async (owner) => {
          if (owner.matched_form_evidence) return owner;
          const detail = await this.getFamily(owner.baseword_key);
          const accepted = detail.forms.filter((form) =>
            owner.matched_forms.some((matched) => normalize(matched) === normalize(form.form)),
          );
          return accepted.length
            ? {
                ...owner,
                matched_forms: accepted.map((form) => form.form),
                matched_form_evidence: accepted[0]!,
              }
            : {
                ...owner,
                match_classes: ["FAMILY_LABEL_ONLY"],
                matched_forms: [],
                matched_form_evidence: null,
              };
        }),
      );
    const [owners, alternatives] = await Promise.all([
      alignOwners(this.expandOwners(manifest, record[1])),
      alignOwners(this.expandOwners(manifest, record[2])),
    ]);
    const allowed = owners.filter((owner) => !owner.blocked);
    return teacherUseResult({
      status: allowed.length === 0 ? "BLOCKED" : allowed.length > 1 ? "AMBIGUOUS" : "RESOLVED",
      submittedQuery,
      normalizedQuery,
      bestPriority: record[0],
      bestOwnerCount: allowed.length,
      owners,
      alternatives,
      identityException: null,
      dataMode: this.getDataMode(),
    });
  }

  async resolveOccurrences(
    text: string,
    occurrences: TokenOccurrence[],
  ): Promise<ResolvedOccurrence[]> {
    const unique = new Map<string, Promise<SurfaceSearchResult>>();
    for (const occurrence of occurrences) {
      if (occurrence.tokenStatus === "SUPPORTED_TOKEN" && !unique.has(occurrence.surface)) {
        unique.set(occurrence.surface, this.searchSurface(occurrence.surface));
      }
    }
    await Promise.all(unique.values());
    return Promise.all(
      occurrences.map(async (occurrence) => {
        if (occurrence.tokenStatus === "UNSUPPORTED_TOKEN") {
          return {
            ...occurrence,
            status: "UNSUPPORTED",
            bestOwnerCount: 0,
            owners: [],
            alternatives: [],
            identityException: null,
            context: contextFor(text, occurrence),
            dataMode: this.getDataMode(),
          };
        }
        const cached = await unique.get(occurrence.surface);
        const result = cached ? teacherUseResult(cached,{text,start:occurrence.startOffset,end:occurrence.endOffset}) : undefined;
        if (!result) throw new Error("Occurrence search result is missing");
        const wordOwners = result.owners.filter(
          (owner) => !owner.match_classes.includes("FAMILY_LABEL_ONLY") && !owner.match_classes.includes("CONDITIONAL_LOOKUP_ONLY"),
        );
        const hasLabelOnly = wordOwners.length !== result.owners.length;
        const allowed = wordOwners.filter((owner) => !owner.blocked);
        return {
          ...occurrence,
          status: hasLabelOnly
            ? allowed.length > 1
              ? "AMBIGUOUS"
              : allowed.length
                ? "RESOLVED"
                : "UNMATCHED"
            : result.status,
          bestOwnerCount: hasLabelOnly ? allowed.length : result.bestOwnerCount,
          owners: wordOwners,
          alternatives: hasLabelOnly ? [...result.owners.filter(owner => !wordOwners.includes(owner)), ...result.alternatives] : result.alternatives,
          identityException: result.identityException,
          grammaticalRelation: result.grammaticalRelation ?? null,
          context: contextFor(text, occurrence),
          dataMode: result.dataMode,
        };
      }),
    );
  }
}
