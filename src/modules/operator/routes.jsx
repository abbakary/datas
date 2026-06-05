/**
 * CONTROL PLANE — routes
 */
import CPDashboard          from "../../pages/controlplane/CPDashboard.jsx";
import CPSources            from "../../pages/controlplane/CPSources.jsx";
import CPDrift              from "../../pages/controlplane/CPDrift.jsx";
import CPIntelligence       from "../../pages/controlplane/CPIntelligence.jsx";
import CPExtractedFeed      from "../../pages/controlplane/CPExtractedFeed.jsx";
import CPExtractedFeedDetail from "../../pages/controlplane/CPExtractedFeedDetail.jsx";
import CPScraper            from "../../pages/controlplane/CPScraper.jsx";
import CPAIEngine           from "../../pages/controlplane/CPAIEngine.jsx";
import CPGroq               from "../../pages/controlplane/CPGroq.jsx";
import CPIntelligenceRecords     from "../../pages/controlplane/CPIntelligenceRecords.jsx";
import CPIntelligenceRecordDetail from "../../pages/controlplane/CPIntelligenceRecordDetail.jsx";
import CPIntelligenceRecordForm   from "../../pages/controlplane/CPIntelligenceRecordForm.jsx";

const routes = [
  { path: "/controlplane",                              element: <CPDashboard /> },
  { path: "/controlplane/sources",                      element: <CPSources /> },
  { path: "/controlplane/drift",                        element: <CPDrift /> },
  { path: "/controlplane/extractions",                  element: <CPExtractedFeed /> },
  { path: "/controlplane/extractions/:id",              element: <CPExtractedFeedDetail /> },
  { path: "/controlplane/intelligence",                 element: <CPIntelligence /> },
  { path: "/controlplane/intelligence/:id",             element: <CPExtractedFeedDetail /> },
  { path: "/controlplane/intelligence-records",         element: <CPIntelligenceRecords /> },
  { path: "/controlplane/intelligence-records/new",     element: <CPIntelligenceRecordForm /> },
  { path: "/controlplane/intelligence-records/:id",     element: <CPIntelligenceRecordDetail /> },
  { path: "/controlplane/intelligence-records/:id/edit", element: <CPIntelligenceRecordForm /> },
  { path: "/controlplane/scraper",                      element: <CPScraper /> },
  { path: "/controlplane/ai",                           element: <CPAIEngine /> },
  { path: "/controlplane/groq",                         element: <CPGroq /> },
];

export default routes;
