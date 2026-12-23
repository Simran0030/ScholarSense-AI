
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileSearch,
  FileText,
  FlaskConical,
  FolderOpen,
  LayoutDashboard,
  LoaderCircle,
  Network,
  Search,
  Sparkles,
  UploadCloud,
  X,
  ExternalLink,
  Quote,
} from "lucide-react";

import "./App.css";
import ResearchWriter from "./pages/ResearchWriter";
import PDFAnalysisResults from "./components/PDFAnalysisResults";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001"
).replace(/\/$/, "");

const NAV_ITEMS = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Research Search", icon: Search },
  { label: "Paper Clusters", icon: Network },
  { label: "PDF Analysis", icon: FileSearch },
  { label: "Research Writer", icon: BookOpen },
];

const pageVariants = {
  initial: {
    opacity: 0,
    y: 18,
    filter: "blur(5px)",
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.4,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    y: -12,
    filter: "blur(4px)",
    transition: {
      duration: 0.2,
    },
  },
};

/* --------------------------------------------------
   HELPER FUNCTIONS
-------------------------------------------------- */

function getPaperTitle(paper) {
  if (typeof paper === "string") {
    return paper;
  }

  return (
    paper?.title ||
    paper?.name ||
    "Untitled research paper"
  );
}

function normalizePaper(paper, index, defaultSource = "ArXiv") {
  return {
    ...paper,

    id:
      paper.id ||
      paper.paper_id ||
      paper.result_id ||
      `paper-${index}`,

    title: getPaperTitle(paper),

    authors: Array.isArray(paper.authors)
      ? paper.authors
          .map((author) =>
            typeof author === "string"
              ? author
              : author.name || ""
          )
          .filter(Boolean)
          .join(", ")
      : paper.authors || "Authors not available",

    summary:
      paper.summary ||
      paper.abstract ||
      paper.description ||
      "No abstract is available for this paper.",

    published:
      paper.published ||
      paper.year ||
      paper.publication_date ||
      "Date not available",

    url:
      paper.url ||
      paper.link ||
      "",

    pdfUrl:
      paper.pdf_url ||
      paper.pdfUrl ||
      "",

    citations:
      paper.citations ??
      paper.cited_by?.total ??
      0,

    source:
      paper.source ||
      defaultSource,
  };
}

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}

function formatSimilarity(value) {
  const score = Number(value);

  if (!Number.isFinite(score)) {
    return "N/A";
  }

  // Supports both 0-1 and 0-100 backend formats.
  const percentage =
    score >= 0 && score <= 1
      ? score * 100
      : score;

  return `${percentage.toFixed(1)}%`;
}

function getClusterPapers(cluster) {
  if (Array.isArray(cluster)) {
    return cluster;
  }

  if (Array.isArray(cluster?.papers)) {
    return cluster.papers;
  }

  if (Array.isArray(cluster?.items)) {
    return cluster.items;
  }

  return [];
}

function getClusterPaper(item) {
  if (
    item &&
    typeof item === "object" &&
    item.paper &&
    typeof item.paper === "object"
  ) {
    return item.paper;
  }

  return item;
}

/* --------------------------------------------------
   MAIN APP
-------------------------------------------------- */

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  // Research search states
  const [query, setQuery] = useState("");
  const [searchSource, setSearchSource] = useState("arxiv");

  const [papers, setPapers] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [similarityMatrix, setSimilarityMatrix] = useState([]);

  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [resultSource, setResultSource] = useState("arxiv");

  // PDF states
  const [selectedFile, setSelectedFile] = useState(null);
  const [pdfResult, setPdfResult] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const fileInputRef = useRef(null);

  /* --------------------------------------------------
     RESEARCH SEARCH
  -------------------------------------------------- */

  async function handleSearch(event, targetPage = "Research Search") {
    event?.preventDefault();

    const topic = query.trim();

    if (!topic) {
      setSearchError("Please enter a research topic.");
      return;
    }

    setActivePage(targetPage);
    setSearchLoading(true);
    setSearchError("");
    setHasSearched(true);

    setPapers([]);
    setClusters([]);
    setSimilarityMatrix([]);

    setResultSource(searchSource);

    try {
      const endpoint =
        searchSource === "google_scholar"
          ? "/semantic/google-scholar"
          : "/semantic/";

      const response = await fetch(
        `${API_BASE_URL}${endpoint}?topic=${encodeURIComponent(topic)}`
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `Unable to search research papers. HTTP ${response.status}`
        );
      }

      const paperData = Array.isArray(data)
        ? data
        : data.papers || data.results || data.items || [];

      const sourceName =
        searchSource === "google_scholar"
          ? "Google Scholar"
          : "ArXiv";

      setPapers(
        paperData.map((paper, index) =>
          normalizePaper(paper, index, sourceName)
        )
      );

      setClusters(
        Array.isArray(data.clusters)
          ? data.clusters
          : []
      );

      setSimilarityMatrix(
        Array.isArray(data.similarity)
          ? data.similarity
          : Array.isArray(data.similarity_matrix)
            ? data.similarity_matrix
            : Array.isArray(data.similarityMatrix)
              ? data.similarityMatrix
              : []
      );

      if (!paperData.length) {
        setSearchError(
          "No papers found. Try a different research topic."
        );
      }
    } catch (error) {
      setSearchError(getErrorMessage(error));
    } finally {
      setSearchLoading(false);
    }
  }

  /* --------------------------------------------------
     PDF FILE SELECTION
  -------------------------------------------------- */

  function handleFileSelection(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setPdfError("");
    setPdfResult(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setSelectedFile(null);
      setPdfError("Please select a PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setPdfError("The selected PDF is empty.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  /* --------------------------------------------------
     PDF UPLOAD
  -------------------------------------------------- */

  async function handlePDFUpload(event) {
    event?.preventDefault();

    if (!selectedFile) {
      setPdfError("Please select a research paper PDF.");
      return;
    }

    setPdfLoading(true);
    setPdfError("");
    setPdfResult(null);

    try {
      const formData = new FormData();

      formData.append("file", selectedFile);

      const response = await fetch(
        `${API_BASE_URL}/pdf/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `PDF analysis failed (HTTP ${response.status}).`
        );
      }

      setPdfResult(data);

      if (!data.analysis) {
        setPdfError(
          "PDF text was extracted, but AI analysis was not returned."
        );
      }
    } catch (error) {
      setPdfError(getErrorMessage(error));
    } finally {
      setPdfLoading(false);
    }
  }

  /* --------------------------------------------------
     CLEAR PDF
  -------------------------------------------------- */

  function clearPDF() {
    setSelectedFile(null);
    setPdfResult(null);
    setPdfError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function openPage(page) {
    setActivePage(page);
  }

  /* --------------------------------------------------
     UI
  -------------------------------------------------- */

  return (
    <div className="app-shell">

      {/* Animated Background */}

      <div
        className="animated-background"
        aria-hidden="true"
      >
        <div className="background-orb orb-purple" />
        <div className="background-orb orb-blue" />
        <div className="background-orb orb-pink" />
        <div className="background-grid" />
      </div>

      {/* Sidebar */}

      <aside className="sidebar">

        <motion.div
          className="brand"
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className="brand-logo"
            whileHover={{
              rotate: -8,
              scale: 1.08,
            }}
            transition={{
              type: "spring",
              stiffness: 300,
            }}
          >
            <BookOpen size={24} />
          </motion.div>

          <div className="brand-copy">
            <h2>ScholarSense</h2>
          </div>
        </motion.div>

        <nav className="sidebar-nav">

          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const isActive = activePage === item.label;

            return (
              <motion.button
                key={item.label}
                type="button"
                className={`nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => openPage(item.label)}
                initial={{
                  opacity: 0,
                  x: -15,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  delay: index * 0.07,
                }}
                whileHover={{ x: 5 }}
                whileTap={{ scale: 0.97 }}
              >
                <Icon size={19} />

                <span>{item.label}</span>

                {isActive && (
                  <motion.span
                    layoutId="active-nav-indicator"
                    className="nav-indicator"
                  >
                    <ChevronRight size={16} />
                  </motion.span>
                )}
              </motion.button>
            );
          })}

        </nav>
      </aside>

      {/* Main Content */}

      <main className="main-content">

        <motion.header
          className="topbar"
          initial={{
            opacity: 0,
            y: -12,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{ duration: 0.4 }}
        >
          <h1>{activePage}</h1>
        </motion.header>

        <div className="page-content">

          <AnimatePresence mode="wait">

            <motion.div
              key={activePage}
              className="animated-page"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >

              {/* ======================================
                  DASHBOARD
              ====================================== */}

              {activePage === "Dashboard" && (
                <section className="page-section">

                  <motion.div
                    className="welcome-banner"
                    initial={{
                      opacity: 0,
                      scale: 0.98,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className="welcome-content">

                      <span className="eyebrow">
                        <Sparkles size={15} />
                        RESEARCH WORKSPACE
                      </span>

                      <h2>
                        Discover. Analyze. Research.
                      </h2>

                      <p>
                        Explore academic papers, analyze research
                        and organize your own research work.
                      </p>

                      <form
                        className="dashboard-search"
                        onSubmit={(event) =>
                          handleSearch(event, "Research Search")
                        }
                      >
                        <Search size={19} />

                        <input
                          type="text"
                          value={query}
                          onChange={(event) =>
                            setQuery(event.target.value)
                          }
                          placeholder="Search research topics..."
                          aria-label="Research topic"
                        />

                        <motion.button
                          type="submit"
                          disabled={searchLoading}
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.96 }}
                        >
                          Explore
                          <ArrowRight size={16} />
                        </motion.button>
                      </form>

                    </div>

                    <div className="welcome-illustration">

                      <div className="illustration-orbit orbit-one" />
                      <div className="illustration-orbit orbit-two" />

                      <motion.div
                        className="illustration-icon"
                        animate={{
                          y: [0, -12, 0],
                          rotate: [0, 3, 0],
                        }}
                        transition={{
                          duration: 5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                      >
                        <BookOpen size={54} />
                      </motion.div>

                      <motion.div
                        className="floating-icon floating-one"
                        animate={{ y: [0, -10, 0] }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                        }}
                      >
                        <FileText size={22} />
                      </motion.div>

                      <motion.div
                        className="floating-icon floating-two"
                        animate={{ y: [0, 10, 0] }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                        }}
                      >
                        <Network size={22} />
                      </motion.div>

                      <motion.div
                        className="floating-icon floating-three"
                        animate={{ y: [0, -8, 0] }}
                        transition={{
                          duration: 3.5,
                          repeat: Infinity,
                        }}
                      >
                        <FlaskConical size={22} />
                      </motion.div>

                    </div>
                  </motion.div>

                  <div className="section-heading">
                    <div>
                      <h2>Explore Your Workspace</h2>
                    </div>
                  </div>

                  <div className="feature-grid">

                    <FeatureCard
                      icon={Search}
                      title="Research Search"
                      description="Find academic papers on your topic."
                      color="purple"
                      onClick={() => openPage("Research Search")}
                    />

                    <FeatureCard
                      icon={Network}
                      title="Paper Clusters"
                      description="Discover groups of related research papers."
                      color="blue"
                      onClick={() => openPage("Paper Clusters")}
                    />

                    <FeatureCard
                      icon={FileSearch}
                      title="PDF Analysis"
                      description="Analyze summaries, research gaps and methodology."
                      color="pink"
                      onClick={() => openPage("PDF Analysis")}
                    />

                    <FeatureCard
                      icon={BookOpen}
                      title="Research Writer"
                      description="Write and organize your research paper."
                      color="orange"
                      onClick={() => openPage("Research Writer")}
                    />

                  </div>
                </section>
              )}

              {/* ======================================
                  RESEARCH SEARCH
              ====================================== */}

              {activePage === "Research Search" && (
                <section className="page-section">

                  <PageIntro
                    icon={Search}
                    title="Research Paper Search"
                    description="Find academic papers using a topic or keyword."
                  />

                  <form
                    className="search-panel"
                    onSubmit={(event) =>
                      handleSearch(event, "Research Search")
                    }
                  >
                    <div className="search-input-row">

                      <Search size={20} />

                      <input
                        value={query}
                        onChange={(event) =>
                          setQuery(event.target.value)
                        }
                        placeholder="e.g. Machine learning for healthcare"
                        aria-label="Research topic"
                      />

                      <SearchSourceSelect
                        value={searchSource}
                        onChange={setSearchSource}
                        disabled={searchLoading}
                      />

                      <motion.button
                        type="submit"
                        disabled={searchLoading}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                      >
                        {searchLoading ? (
                          <>
                            <LoaderCircle
                              className="spin"
                              size={17}
                            />
                            Searching...
                          </>
                        ) : (
                          <>
                            Search
                            <ArrowRight size={16} />
                          </>
                        )}
                      </motion.button>

                    </div>
                  </form>

                  {searchError && (
                    <MessageBanner
                      type="error"
                      message={searchError}
                      onClose={() => setSearchError("")}
                    />
                  )}

                  {searchLoading && (
                    <LoadingPanel
                      message={
                        searchSource === "google_scholar"
                          ? "Searching Google Scholar papers..."
                          : "Searching ArXiv research papers..."
                      }
                    />
                  )}

                  {!searchLoading &&
                    hasSearched &&
                    papers.length > 0 && (
                      <>

                        <div className="results-heading">

                          <div>
                            <h2>Search Results</h2>

                            <p>
                              {papers.length} papers found for
                              {" "} "{query.trim()}"
                            </p>

                            <p>
                              Source:{" "}
                              {resultSource === "google_scholar"
                                ? "Google Scholar"
                                : "ArXiv"}
                            </p>
                          </div>

                          <span className="result-count">
                            {papers.length} papers
                          </span>

                        </div>

                        <div className="paper-list">

                          {papers.map((paper, index) => (
                            <PaperCard
                              key={paper.id}
                              paper={paper}
                              index={index}
                            />
                          ))}

                        </div>
                      </>
                    )}

                  {!searchLoading && !hasSearched && (
                    <EmptyState
                      icon={Search}
                      title="Find Research Papers"
                      description="Enter a research topic and select your preferred source to get started."
                    />
                  )}

                </section>
              )}

              {/* ======================================
                  PAPER CLUSTERS
              ====================================== */}

              {activePage === "Paper Clusters" && (
                <section className="page-section">

                  <PageIntro
                    icon={Network}
                    title="Paper Clusters"
                    description="Explore related papers, common research themes and their semantic similarity."
                  />

                  <form
                    className="search-panel"
                    onSubmit={(event) =>
                      handleSearch(event, "Paper Clusters")
                    }
                  >
                    <div className="search-input-row">

                      <Search size={20} />

                      <input
                        value={query}
                        onChange={(event) =>
                          setQuery(event.target.value)
                        }
                        placeholder="Enter a research topic..."
                        aria-label="Research topic"
                      />

                      <SearchSourceSelect
                        value={searchSource}
                        onChange={setSearchSource}
                        disabled={searchLoading}
                      />

                      <motion.button
                        type="submit"
                        disabled={searchLoading}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                      >
                        {searchLoading ? (
                          <>
                            <LoaderCircle
                              className="spin"
                              size={17}
                            />
                            Processing...
                          </>
                        ) : (
                          <>
                            Generate Clusters
                            <ArrowRight size={16} />
                          </>
                        )}
                      </motion.button>

                    </div>
                  </form>

                  {searchError && (
                    <MessageBanner
                      type="error"
                      message={searchError}
                      onClose={() => setSearchError("")}
                    />
                  )}

                  {searchLoading && (
                    <LoadingPanel
                      message="Generating paper clusters..."
                    />
                  )}

                  {!searchLoading && clusters.length > 0 && (
                    <>
                      <div className="results-heading">

                        <div>
                          <h2>Research Paper Groups</h2>

                          <p>
                            {clusters.length} research clusters
                            generated for "{query.trim()}"
                          </p>
                        </div>

                        <span className="result-count">
                          {clusters.reduce(
                            (total, cluster) =>
                              total +
                              getClusterPapers(cluster).length,
                            0
                          )} papers
                        </span>

                      </div>

                      <div className="analysis-card-grid">

                        {clusters.map((cluster, index) => {

                          const items = getClusterPapers(cluster);

                          const clusterId =
                            cluster.cluster_id ??
                            cluster.id ??
                            index;

                          const clusterTitle =
                            cluster.cluster_title ||
                            cluster.label ||
                            `Cluster ${index + 1}`;

                          const keywords = Array.isArray(
                            cluster.common_keywords
                          )
                            ? cluster.common_keywords
                            : [];

                          const averageSimilarity =
                            cluster.average_similarity;

                          return (
                            <motion.article
                              className="analysis-card"
                              key={clusterId}
                              initial={{
                                opacity: 0,
                                y: 18,
                              }}
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              transition={{
                                delay: index * 0.08,
                              }}
                              whileHover={{ y: -4 }}
                              style={{
                                gridColumn: "1 / -1",
                                padding: "24px",
                              }}
                            >

                              {/* Cluster Heading */}

                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "14px",
                                  marginBottom: "20px",
                                }}
                              >

                                <div className="cluster-card-icon">
                                  <Network size={22} />
                                </div>

                                <div style={{ flex: 1 }}>
                                  <span
                                    style={{
                                      fontSize: "12px",
                                      color: "#8065c5",
                                      fontWeight: 700,
                                    }}
                                  >
                                    CLUSTER {index + 1}
                                  </span>

                                  <h3
                                    style={{
                                      margin: "4px 0",
                                    }}
                                  >
                                    {clusterTitle}
                                  </h3>

                                  <p>
                                    {cluster.total_papers ??
                                      items.length} papers grouped together
                                  </p>
                                </div>

                              </div>

                              {/* Cluster Statistics */}

                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: "12px",
                                  marginBottom: "22px",
                                }}
                              >

                                <div
                                  style={{
                                    background: "#f0ebff",
                                    borderRadius: "10px",
                                    padding: "13px 17px",
                                  }}
                                >
                                  <span
                                    style={{
                                      display: "block",
                                      fontSize: "11px",
                                      color: "#74658f",
                                    }}
                                  >
                                    Average Cosine Similarity
                                  </span>

                                  <strong
                                    style={{
                                      display: "block",
                                      fontSize: "21px",
                                      color: "#6853a5",
                                      marginTop: "5px",
                                    }}
                                  >
                                    {averageSimilarity !== undefined &&
                                    averageSimilarity !== null
                                      ? formatSimilarity(
                                          averageSimilarity
                                        )
                                      : "Not available"}
                                  </strong>
                                </div>

                                <div
                                  style={{
                                    background: "#f2f6ff",
                                    borderRadius: "10px",
                                    padding: "13px 17px",
                                  }}
                                >
                                  <span
                                    style={{
                                      display: "block",
                                      fontSize: "11px",
                                      color: "#68799b",
                                    }}
                                  >
                                    Total Papers
                                  </span>

                                  <strong
                                    style={{
                                      display: "block",
                                      fontSize: "21px",
                                      color: "#4965a5",
                                      marginTop: "5px",
                                    }}
                                  >
                                    {cluster.total_papers ??
                                      items.length}
                                  </strong>
                                </div>

                              </div>

                              {/* Common Keywords */}

                              <div style={{ marginBottom: "22px" }}>

                                <h4
                                  style={{
                                    marginBottom: "11px",
                                  }}
                                >
                                  <Sparkles
                                    size={16}
                                    style={{
                                      display: "inline",
                                      verticalAlign: "middle",
                                      marginRight: "7px",
                                    }}
                                  />
                                  Common Research Keywords
                                </h4>

                                {keywords.length > 0 ? (
                                  <div
                                    style={{
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: "8px",
                                    }}
                                  >
                                    {keywords.map(
                                      (keyword, keywordIndex) => (
                                        <span
                                          key={`${keyword}-${keywordIndex}`}
                                          style={{
                                            background: "#f0ebff",
                                            color: "#6853a5",
                                            padding: "6px 12px",
                                            borderRadius: "20px",
                                            fontSize: "12px",
                                            fontWeight: 600,
                                          }}
                                        >
                                          {keyword}
                                        </span>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <p>
                                    Common keywords are not available.
                                  </p>
                                )}

                              </div>

                              {/* Explanation */}

                              <div
                                style={{
                                  background: "#f8f6ff",
                                  border: "1px solid #e8e0fa",
                                  borderRadius: "12px",
                                  padding: "17px",
                                  marginBottom: "22px",
                                }}
                              >

                                <h4
                                  style={{
                                    color: "#604b9b",
                                    marginBottom: "10px",
                                  }}
                                >
                                  <Sparkles
                                    size={17}
                                    style={{
                                      display: "inline",
                                      verticalAlign: "middle",
                                      marginRight: "7px",
                                    }}
                                  />
                                  Why are these papers grouped together?
                                </h4>

                                <p
                                  style={{
                                    color: "#51486a",
                                    lineHeight: 1.7,
                                    margin: 0,
                                    fontSize: "14px",
                                  }}
                                >
                                  {cluster.reason ||
                                    "The backend did not return a detailed explanation for this cluster."}
                                </p>

                              </div>

                              {/* Papers List */}

                              <div>

                                <h4
                                  style={{
                                    marginBottom: "13px",
                                  }}
                                >
                                  <BookOpen
                                    size={17}
                                    style={{
                                      display: "inline",
                                      verticalAlign: "middle",
                                      marginRight: "7px",
                                    }}
                                  />
                                  Papers in This Cluster
                                </h4>

                                {items.length > 0 ? (
                                  <div
                                    style={{
                                      display: "flex",
                                      flexDirection: "column",
                                      gap: "10px",
                                    }}
                                  >

                                    {items.map(
                                      (item, itemIndex) => {

                                        const paper =
                                          getClusterPaper(item);

                                        const title =
                                          getPaperTitle(paper);

                                        const score =
                                          item?.similarity_score ??
                                          paper?.similarity_score;

                                        return (
                                          <div
                                            className="cluster-paper"
                                            key={
                                              paper?.id ||
                                              `${clusterId}-${itemIndex}`
                                            }
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                              gap: "12px",
                                              padding: "12px",
                                              borderRadius: "9px",
                                              background: "#faf9fd",
                                            }}
                                          >

                                            <div
                                              style={{
                                                display: "flex",
                                                alignItems: "flex-start",
                                                gap: "10px",
                                                flex: 1,
                                                minWidth: 0,
                                              }}
                                            >
                                              <FileText
                                                size={17}
                                                style={{
                                                  flexShrink: 0,
                                                  marginTop: "2px",
                                                }}
                                              />

                                              <span
                                                style={{
                                                  lineHeight: 1.5,
                                                  overflowWrap: "anywhere",
                                                }}
                                              >
                                                {title}
                                              </span>
                                            </div>

                                            {score !== undefined &&
                                              score !== null && (
                                                <span
                                                  style={{
                                                    flexShrink: 0,
                                                    fontSize: "12px",
                                                    fontWeight: 700,
                                                    color: "#6853a5",
                                                    background: "#f0ebff",
                                                    padding: "5px 9px",
                                                    borderRadius: "20px",
                                                  }}
                                                >
                                                  {formatSimilarity(score)}
                                                </span>
                                              )}

                                          </div>
                                        );
                                      }
                                    )}

                                  </div>
                                ) : (
                                  <p>
                                    No papers were returned for this cluster.
                                  </p>
                                )}

                              </div>

                            </motion.article>
                          );
                        })}

                      </div>
                    </>
                  )}

                  {/* Similarity Matrix */}

                  {!searchLoading &&
                    similarityMatrix.length > 0 && (
                      <section className="matrix-panel">

                        <div className="section-heading">
                          <h2>Paper Similarity Matrix</h2>
                        </div>

                        <p style={{ marginBottom: "14px" }}>
                          This matrix shows pairwise cosine similarity
                          between the retrieved research papers.
                        </p>

                        <div className="matrix-scroll">

                          <table className="similarity-table">

                            <tbody>

                              {similarityMatrix.map(
                                (row, rowIndex) => (
                                  <tr key={`row-${rowIndex}`}>

                                    {(Array.isArray(row) ? row : []).map(
                                      (value, columnIndex) => {

                                        const score = Number(value);

                                        const safeScore =
                                          Number.isFinite(score)
                                            ? Math.max(
                                                0,
                                                Math.min(1, score)
                                              )
                                            : 0;

                                        return (
                                          <td
                                            key={`cell-${rowIndex}-${columnIndex}`}
                                            title={`Similarity: ${
                                              Number.isFinite(score)
                                                ? score.toFixed(3)
                                                : "N/A"
                                            }`}
                                            style={{
                                              backgroundColor:
                                                `rgba(124, 92, 220, ${
                                                  0.08 + safeScore * 0.82
                                                })`,

                                              color:
                                                safeScore > 0.62
                                                  ? "#ffffff"
                                                  : "#463773",
                                            }}
                                          >
                                            {Number.isFinite(score)
                                              ? score.toFixed(2)
                                              : "—"}
                                          </td>
                                        );
                                      }
                                    )}

                                  </tr>
                                )
                              )}

                            </tbody>

                          </table>

                        </div>
                      </section>
                    )}

                  {!searchLoading &&
                    !hasSearched &&
                    clusters.length === 0 && (
                      <EmptyState
                        icon={Network}
                        title="Explore Paper Clusters"
                        description="Select a source and search a topic to generate related paper groups."
                      />
                    )}

                  {!searchLoading &&
                    hasSearched &&
                    clusters.length === 0 &&
                    similarityMatrix.length === 0 &&
                    !searchError && (
                      <EmptyState
                        icon={Network}
                        title="No clusters found"
                        description="No clustering data was returned for this search."
                      />
                    )}

                </section>
              )}

              {/* ======================================
                  PDF ANALYSIS
              ====================================== */}

              {activePage === "PDF Analysis" && (
                <section className="page-section">

                  <PageIntro
                    icon={FileSearch}
                    title="PDF Analysis"
                    description="Upload a research paper to generate academic insights."
                  />

                  <div className="pdf-feature-grid">

                    <MiniFeature
                      icon={FileText}
                      title="Summary"
                      description="Understand the main findings."
                    />

                    <MiniFeature
                      icon={Search}
                      title="Research Gaps"
                      description="Identify research opportunities."
                    />

                    <MiniFeature
                      icon={FlaskConical}
                      title="Methodology"
                      description="Understand methods and datasets."
                    />

                    <MiniFeature
                      icon={Sparkles}
                      title="Future Scope"
                      description="Explore future research directions."
                    />

                  </div>

                  <form
                    className="pdf-upload-panel"
                    onSubmit={handlePDFUpload}
                  >

                    <div className="upload-panel-heading">

                      <div className="upload-heading-icon">
                        <UploadCloud size={25} />
                      </div>

                      <div>
                        <h2>Upload Research Paper</h2>
                      </div>

                    </div>

                    <div
                      className={`upload-dropzone ${
                        selectedFile ? "file-selected" : ""
                      }`}
                      onDragOver={(event) =>
                        event.preventDefault()
                      }
                      onDrop={(event) => {
                        event.preventDefault();

                        const file =
                          event.dataTransfer.files?.[0];

                        if (!file) return;

                        if (
                          file.type !== "application/pdf" &&
                          !file.name.toLowerCase().endsWith(".pdf")
                        ) {
                          setPdfError("Please drop a PDF file.");
                          return;
                        }

                        if (file.size === 0) {
                          setPdfError("The selected PDF is empty.");
                          return;
                        }

                        setPdfError("");
                        setPdfResult(null);
                        setSelectedFile(file);

                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                    >

                      <div className="dropzone-icon">
                        <UploadCloud size={30} />
                      </div>

                      <h3>
                        {selectedFile
                          ? "PDF selected"
                          : "Drag and drop your PDF here"}
                      </h3>

                      <p>
                        {selectedFile
                          ? selectedFile.name
                          : "Or browse your computer"}
                      </p>

                      <input
                        ref={fileInputRef}
                        id="research-pdf"
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleFileSelection}
                        hidden
                      />

                      <motion.button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          fileInputRef.current?.click()
                        }
                        disabled={pdfLoading}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                      >
                        <FolderOpen size={17} />

                        {selectedFile
                          ? "Choose Another PDF"
                          : "Browse PDF"}
                      </motion.button>

                      {selectedFile && (
                        <div className="selected-file-row">

                          <FileText size={17} />

                          <span>{selectedFile.name}</span>

                          <span className="file-size">
                            {(
                              selectedFile.size /
                              (1024 * 1024)
                            ).toFixed(2)} MB
                          </span>

                          <button
                            type="button"
                            className="icon-button"
                            aria-label="Remove selected PDF"
                            onClick={clearPDF}
                            disabled={pdfLoading}
                          >
                            <X size={17} />
                          </button>

                        </div>
                      )}

                    </div>

                    <div className="upload-panel-footer">

                      <motion.button
                        type="submit"
                        className="primary-button"
                        disabled={!selectedFile || pdfLoading}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                      >
                        {pdfLoading ? (
                          <>
                            <LoaderCircle
                              className="spin"
                              size={18}
                            />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Sparkles size={18} />
                            Analyze Paper
                          </>
                        )}
                      </motion.button>

                    </div>
                  </form>

                  {pdfError && (
                    <MessageBanner
                      type="error"
                      message={pdfError}
                      onClose={() => setPdfError("")}
                    />
                  )}

                  {pdfLoading && (
                    <LoadingPanel
                      message="Analyzing your research paper..."
                    />
                  )}

                  {pdfResult && !pdfLoading && (
                    <div className="pdf-result-section">

                      <div className="results-heading">

                        <div>
                          <h2>Analysis Results</h2>
                        </div>

                        <button
                          type="button"
                          className="secondary-button"
                          onClick={clearPDF}
                        >
                          Analyze Another PDF
                        </button>

                      </div>

                      <div className="stats-grid pdf-stats-grid">

                        <StatCard
                          icon={FileText}
                          title="File Name"
                          value={
                            pdfResult.filename ||
                            selectedFile?.name ||
                            "PDF"
                          }
                          compact
                        />

                        <StatCard
                          icon={FileSearch}
                          title="Extracted Characters"
                          value={formatNumber(
                            pdfResult.text_length
                          )}
                          compact
                        />

                        <StatCard
                          icon={FolderOpen}
                          title="Text Chunks"
                          value={formatNumber(
                            pdfResult.total_chunks
                          )}
                          compact
                        />

                      </div>

                      {pdfResult.analysis && (
                        <PDFAnalysisResults
                          analysis={pdfResult.analysis}
                        />
                      )}

                      {Array.isArray(pdfResult.chunks) &&
                        pdfResult.chunks.length > 0 && (
                          <details className="extracted-text-panel">

                            <summary>
                              <FileText size={18} />
                              <span>Extracted Text Preview</span>
                            </summary>

                            <div className="chunks-list">

                              {pdfResult.chunks.map(
                                (chunk, index) => (
                                  <article
                                    className="chunk-card"
                                    key={`chunk-${index}`}
                                  >
                                    <h4>Chunk {index + 1}</h4>

                                    <pre>
                                      {typeof chunk === "string"
                                        ? chunk
                                        : JSON.stringify(
                                            chunk,
                                            null,
                                            2
                                          )}
                                    </pre>
                                  </article>
                                )
                              )}

                            </div>

                          </details>
                        )}

                    </div>
                  )}

                </section>
              )}

              {/* ======================================
                  RESEARCH WRITER
              ====================================== */}

              {activePage === "Research Writer" && (
                <section className="page-section research-writer-page">
                  <ResearchWriter />
                </section>
              )}

            </motion.div>

          </AnimatePresence>

        </div>

        <footer className="app-footer">
          ScholarSense AI
        </footer>

      </main>
    </div>
  );
}

/* --------------------------------------------------
   SEARCH SOURCE SELECTOR
-------------------------------------------------- */

function SearchSourceSelect({
  value,
  onChange,
  disabled = false,
}) {
  return (
    <select
      className="search-source-select"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Select research paper source"
      disabled={disabled}
    >
      <option value="arxiv">ArXiv</option>
      <option value="google_scholar">Google Scholar</option>
    </select>
  );
}

/* --------------------------------------------------
   PAPER CARD
-------------------------------------------------- */

function PaperCard({ paper, index }) {
  return (
    <motion.article
      className="paper-card"
      initial={{
        opacity: 0,
        y: 18,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        delay: index * 0.06,
      }}
      whileHover={{ y: -4 }}
    >

      <div className="paper-card-top">

        <div className="paper-number">
          <FileText size={21} />
        </div>

        <span className="paper-date">
          {String(paper.published)}
        </span>

      </div>

      <h3>{paper.title}</h3>

      <p className="paper-authors">
        {paper.authors}
      </p>

      <p className="paper-summary">
        {paper.summary}
      </p>

      <div className="paper-card-bottom">

        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >

          <span className="paper-index">
            Paper {index + 1}
          </span>

          <span
            style={{
              fontSize: "11px",
              fontWeight: 600,
              color: "#6853a5",
              background: "#f0ebff",
              borderRadius: "20px",
              padding: "5px 9px",
            }}
          >
            {paper.source}
          </span>

          {Number(paper.citations) > 0 && (
            <span
              className="paper-index"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Quote size={13} />
              {formatNumber(paper.citations)} citations
            </span>
          )}

        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            flexWrap: "wrap",
          }}
        >

          {paper.url && (
            <a
              className="text-link"
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Read Paper
              <ExternalLink size={14} />
            </a>
          )}

          {paper.pdfUrl && (
            <a
              className="text-link"
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              PDF
              <FileText size={15} />
            </a>
          )}

        </div>

      </div>

    </motion.article>
  );
}

/* --------------------------------------------------
   REUSABLE COMPONENTS
-------------------------------------------------- */

function PageIntro({
  icon: Icon,
  title,
  description,
}) {
  return (
    <motion.div
      className="page-intro"
      initial={{
        opacity: 0,
        x: -12,
      }}
      animate={{
        opacity: 1,
        x: 0,
      }}
      transition={{ duration: 0.4 }}
    >

      <div className="page-intro-icon">
        <Icon size={24} />
      </div>

      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

    </motion.div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
  color = "purple",
  onClick,
}) {
  return (
    <motion.button
      type="button"
      className="feature-card"
      onClick={onClick}
      whileHover={{
        y: -7,
        scale: 1.02,
      }}
      whileTap={{ scale: 0.97 }}
      transition={{
        type: "spring",
        stiffness: 280,
        damping: 18,
      }}
    >

      <motion.div
        className={`feature-icon ${color}`}
        whileHover={{
          rotate: -8,
          scale: 1.1,
        }}
      >
        <Icon size={23} />
      </motion.div>

      <h3>{title}</h3>

      <p>{description}</p>

      <span className="feature-link">
        Open
        <ArrowRight size={15} />
      </span>

    </motion.button>
  );
}

function StatCard({
  icon: Icon,
  title,
  value,
  compact = false,
}) {
  return (
    <motion.div
      className={`stat-card ${
        compact ? "stat-card-compact" : ""
      }`}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >

      <div className="stat-card-top">

        <span className="stat-icon">
          <Icon size={20} />
        </span>

        <span className="stat-title">
          {title}
        </span>

      </div>

      <div className="stat-value">
        {value}
      </div>

    </motion.div>
  );
}

function MiniFeature({
  icon: Icon,
  title,
  description,
}) {
  return (
    <motion.div
      className="mini-feature"
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >

      <div className="mini-feature-icon">
        <Icon size={20} />
      </div>

      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

    </motion.div>
  );
}

function MessageBanner({
  type = "error",
  message,
  onClose,
}) {
  return (
    <motion.div
      className={`message-banner ${type}`}
      initial={{
        opacity: 0,
        y: -8,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        y: -8,
      }}
    >

      {type === "success" ? (
        <CheckCircle2 size={19} />
      ) : (
        <AlertCircle size={19} />
      )}

      <p>{message}</p>

      {onClose && (
        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Dismiss message"
        >
          <X size={17} />
        </button>
      )}

    </motion.div>
  );
}

function LoadingPanel({ message }) {
  return (
    <motion.div
      className="loading-panel"
      initial={{
        opacity: 0,
        scale: 0.97,
      }}
      animate={{
        opacity: 1,
        scale: 1,
      }}
    >

      <LoaderCircle
        size={27}
        className="spin"
      />

      <p>{message}</p>

    </motion.div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}) {
  return (
    <motion.div
      className="empty-state"
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{ duration: 0.4 }}
    >

      <div className="empty-state-icon">
        <Icon size={29} />
      </div>

      <h3>{title}</h3>

      <p>{description}</p>

    </motion.div>
  );
}

export default App;
