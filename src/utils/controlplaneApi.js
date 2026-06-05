import axios from "axios";

const CP_BASE =
  import.meta.env.VITE_CP_API_BASE || "https://engine-api.daliportal.com";
  

const cpApi = axios.create({
  baseURL: CP_BASE,
  headers: { "Content-Type": "application/json" },
});

cpApi.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default cpApi;

/* ── Typed service calls ─────────────────────────────────────────────────── */
export const cpService = {
  // Health
  health: () => cpApi.get("/"),

  // ── Sources (CRUD via /sources — uses numeric source id) ────────────────
  listSources:  (params = {}) => cpApi.get("/sources", { params }),
  getSource:    (id)          => cpApi.get(`/sources/${id}`),
  addSource:    (data)        => cpApi.post("/sources", data),
  updateSource: (id, data)    => cpApi.put(`/sources/${id}`, data),
  deleteSource: (id)          => cpApi.delete(`/sources/${id}`),
  // id here is numeric source id
  updateStatus: (id, status)  => cpApi.put(`/sources/${id}/status`, { status }),
  enableSource: (id)          => cpApi.put(`/sources/${id}/status`, { status: "active" }),
  disableSource:(id)          => cpApi.put(`/sources/${id}/status`, { status: "inactive" }),

  // ── Engine sources (by institution_id string) ───────────────────────────
  engineListSources:     ()               => cpApi.get("/engine/sources"),
  engineGetSource:       (institution_id) => cpApi.get(`/engine/sources/${institution_id}`),
  engineAddSource:       (data)           => cpApi.post("/engine/sources", data),
  engineUpdateSource:    (institution_id, data) => cpApi.patch(`/engine/sources/${institution_id}`, data),
  engineEnableSource:    (institution_id) => cpApi.patch(`/engine/sources/${institution_id}/enable`),
  engineDisableSource:   (institution_id) => cpApi.patch(`/engine/sources/${institution_id}/disable`),
  engineDeleteSource:    (institution_id) => cpApi.delete(`/engine/sources/${institution_id}`),

  // ── Intelligence buffer (/intelligence-buffer) ──────────────────────────
  listBufferEntries:     (params = {}) => cpApi.get("/intelligence-buffer", { params }),
  getBufferEntry:        (id)          => cpApi.get(`/intelligence-buffer/${id}`),
  createBufferEntry:     (data)        => cpApi.post("/intelligence-buffer", data),
  updateBufferEntry:     (id, data)    => cpApi.put(`/intelligence-buffer/${id}`, data),
  deleteBufferEntry:     (id)          => cpApi.delete(`/intelligence-buffer/${id}`),
  updateBufferSyncStatus:(id, data)    => cpApi.put(`/intelligence-buffer/${id}/sync-status`, data),

  // ── Engine intelligence records (/engine/intelligence) ──────────────────
  listRecords:    (params = {}) => cpApi.get("/engine/intelligence/records", { params }),
  getRecord:      (id)          => cpApi.get(`/engine/intelligence/records/${id}`),
  getRecordByTrace:(trace_id)   => cpApi.get(`/engine/intelligence/trace/${trace_id}`),
  getPendingRecords:(params={}) => cpApi.get("/engine/intelligence/pending", { params }),
  getDriftRecords: ()           => cpApi.get("/engine/intelligence/drift"),
  createRecord:   (data)        => cpApi.post("/engine/intelligence/records", data),
  updateRecord:   (id, data)    => cpApi.patch(`/engine/intelligence/records/${id}`, data),
  deleteRecord:   (id)          => cpApi.delete(`/engine/intelligence/records/${id}`),

  // Summary — replaces the old /stats call
  // Returns { count, sources: [{institution_id,total,synced,pending,failed,drifted,ai_classified,last_seen}] }
  stats: () => cpApi.get("/engine/intelligence/summary"),

  // ── Engine admin actions ─────────────────────────────────────────────────
  forceSync:    () => cpApi.post("/engine/intelligence/admin/force-sync"),
  purgeSynced:  () => cpApi.delete("/engine/intelligence/admin/purge-synced"),
  retryDrift:   () => cpApi.post("/engine/intelligence/admin/retry-drift"),
  promoteBuffer:() => cpApi.post("/engine/intelligence/admin/promote-buffer"),

  // ── Scraper scheduler (/engine/scraper) ─────────────────────────────────
  scraperStatus:  ()       => cpApi.get("/engine/scraper/status"),
  scraperStart:   (data)   => cpApi.post("/engine/scraper/start", data),
  scraperStop:    ()       => cpApi.post("/engine/scraper/stop"),
  scraperConfig:  (data)   => cpApi.patch("/engine/scraper/config", data),
  scraperRunOnce: (data)   => cpApi.post("/engine/scraper/run-once", data || {}),
  scraperTestSource: (data) => cpApi.post("/engine/scraper/test-source", data),

  // ── AI / classifier ──────────────────────────────────────────────────────
  aiTest:               ()     => cpApi.post("/engine/ai/test"),
  openaiTest:           ()     => cpApi.post("/engine/openai/test"),
  classifyPending:      (limit) => cpApi.post(`/engine/classifier/run-pending${limit ? `?limit=${limit}` : ""}`),
  classifyRecord:       (id)   => cpApi.post(`/engine/classifier/records/${id}`),

  // ── Groq AI ──────────────────────────────────────────────────────────────
  groqModels:     ()       => cpApi.get("/engine/groq/models"),
  groqChat:       (data)   => cpApi.post("/engine/groq/chat", data),
  groqSummary:    (data)   => cpApi.post("/engine/groq/summary", data),
  groqReadImage:  (data)   => cpApi.post("/engine/groq/vision/read-image", data),
};
