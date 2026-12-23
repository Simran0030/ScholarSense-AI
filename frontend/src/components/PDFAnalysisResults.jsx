
import "./PDFAnalysisResults.css";

function PDFAnalysisResults({ analysis }) {
  if (!analysis) return null;

  const sections = [
    {
      title: "Research Objectives",
      value: analysis.research_objectives,
    },
    {
      title: "Key Findings",
      value: analysis.key_findings,
    },
    {
      title: "Research Gaps",
      value: analysis.research_gaps,
    },
    {
      title: "Limitations",
      value: analysis.limitations,
    },
    {
      title: "Future Scope",
      value: analysis.future_scope,
    },
    {
      title: "Keywords",
      value: analysis.keywords,
    },
    {
      title: "Missing Information",
      value: analysis.missing_information,
    },
  ];

  const renderValue = (value) => {
    if (Array.isArray(value)) {
      if (value.length === 0) return "Not identified in the extracted text.";

      return (
        <ul>
          {value.map((item, index) => (
            <li key={index}>
              {typeof item === "string"
                ? item
                : Object.entries(item)
                    .map(([key, val]) => {
                      const label = key
                        .replaceAll("_", " ")
                        .replace(/^./, (char) => char.toUpperCase());

                      return `${label}: ${
                        Array.isArray(val)
                          ? val.join(", ")
                          : String(val ?? "")
                      }`;
                    })
                    .join(" — ")}
            </li>
          ))}
        </ul>
      );
    }

    return value || "Not identified in the extracted text.";
  };

  return (
    <section className="analysis-results">
      <div className="analysis-heading">
        <span>AI RESEARCH INSIGHTS</span>
        <h2>Research Paper Analysis</h2>
        <p>
          Structured insights generated from the extracted paper.
          Suggested interpretations may require your verification.
        </p>
      </div>

      <article className="analysis-card">
        <h3>Summary</h3>
        <p>{analysis.summary || "No summary available."}</p>
      </article>

      <article className="analysis-card">
        <h3>Problem Statement</h3>
        <p>
          {analysis.problem_statement ||
            "Not identified in the extracted text."}
        </p>
      </article>

      <article className="analysis-card">
        <h3>Methodology</h3>
        <p>
          {analysis.methodology ||
            "Not identified in the extracted text."}
        </p>
      </article>

      <div className="analysis-grid">
        {sections.map((section) => (
          <article className="analysis-card" key={section.title}>
            <h3>{section.title}</h3>
            <div>{renderValue(section.value)}</div>
          </article>
        ))}
      </div>

      <article className="analysis-card">
        <h3>Conclusion</h3>
        <p>{analysis.conclusion || "No conclusion available."}</p>
      </article>

      {analysis.analysis_scope && (
        <p className="analysis-scope">
          <strong>Analysis scope:</strong> {analysis.analysis_scope}
        </p>
      )}
    </section>
  );
}

export default PDFAnalysisResults;
