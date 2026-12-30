import type { RunCompetitiveResearchOutput as Result } from '../../types/pipeline.types';

const labels = ['Problem uniqueness', 'Market timing', 'Defensibility', 'Feasibility'];
function list(items?: string[]) {
    return (
        <ul>
            {items?.map((s, i) => (
                <li key={i}>{s}</li>
            ))}
        </ul>
    );
}

export default function Report({ data }: { data: Partial<Result> }) {
    const { report, ideaAnalysis: idea, profiles, comparison, marketGaps, innovationScores: scores } = data;
    const demo = data.mode === 'demo';
    if (data.error) return <p role="alert">{data.message || data.error}</p>;
    return (
        <article className="gf report">
            <header>
                <div className="eyebrow">
                    {demo ? 'DEMO · FICTIONAL DATA' : 'AI ANALYSIS · CHECK SOURCES'}
                    {data.generatedAt && '  /  ' + new Date(data.generatedAt).toLocaleDateString()}
                </div>
                <h1>{report?.title || (marketGaps ? 'Market gaps' : 'Innovation score')}</h1>
                {report && <p>{report.executiveSummary}</p>}
            </header>
            {data.steps && (
                <details>
                    <summary>{data.steps.length} research stages</summary>
                    <ol>
                        {data.steps.map((s) => (
                            <li key={s.stepNumber}>
                                {s.stepName} · {s.status}
                            </li>
                        ))}
                    </ol>
                </details>
            )}
            {idea && (
                <section>
                    <h2>Idea brief</h2>
                    <strong>{idea.valueProposition}</strong>
                    <p>{idea.coreProblem}</p>
                    <small>
                        {idea.category} · {idea.targetAudience}
                    </small>
                </section>
            )}
            {scores && (
                <section>
                    <div className="bar">
                        <h2>Innovation score</h2>
                        <b className="score">
                            {scores.overallScore}
                            <small> / 100</small>
                        </b>
                    </div>
                    <div className="scale">
                        {(
                            [
                                'problemUniqueness',
                                'marketTiming',
                                'moatPotential',
                                'executionFeasibility',
                            ] as const
                        ).map((key, i) => (
                            <div key={key}>
                                <span>
                                    {labels[i]} · {scores.dimensionScores[key]}
                                </span>
                                <progress max={100} value={scores.dimensionScores[key]} />
                            </div>
                        ))}
                    </div>
                    <p>{scores.explanation}</p>
                    <small>Average of four estimates. This score cannot predict startup success.</small>
                </section>
            )}
            {comparison && (
                <section>
                    <h2>Product comparison</h2>
                    <p>{comparison.summary}</p>
                    <div className="scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>Criteria</th>
                                    {profiles?.map((p) => (
                                        <th key={p.website}>{p.name}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {comparison.comparisonTable.map((row) => (
                                    <tr key={row.feature}>
                                        <th>{row.feature}</th>
                                        {profiles?.map((p) => (
                                            <td key={p.website}>{row.scores[p.name]}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
            {marketGaps && (
                <section>
                    <h2>Gaps to validate</h2>
                    {marketGaps.gaps.map((g, i) => (
                        <div className="gap" key={i}>
                            <h3>
                                {i + 1}. {g.title}
                            </h3>
                            <p>{g.description}</p>
                            <small>
                                {g.targetSegment} · Impact {g.opportunitySize} · Effort {g.difficulty}
                            </small>
                        </div>
                    ))}
                    {!!marketGaps.unaddressedProblems.length && (
                        <>
                            <h3>Possible pain points</h3>
                            {list(marketGaps.unaddressedProblems)}
                        </>
                    )}
                    {!!marketGaps.whitespaceOpportunities.length && (
                        <>
                            <h3>Opportunities</h3>
                            {list(marketGaps.whitespaceOpportunities)}
                        </>
                    )}
                </section>
            )}
            {report?.sections?.map((s, i) => (
                <section key={i}>
                    <h2>{s.heading}</h2>
                    <p>{s.content}</p>
                </section>
            ))}
            {scores && (
                <section>
                    <h2>Next steps</h2>
                    {list(scores.recommendations)}
                    {!!scores.riskFactors.length && (
                        <>
                            <h3>Risks</h3>
                            {list(scores.riskFactors)}
                        </>
                    )}
                </section>
            )}
            {!!report?.keyTakeaways?.length && (
                <section>
                    <h2>Key takeaways</h2>
                    {list(report.keyTakeaways)}
                </section>
            )}
            {!!profiles?.length && (
                <section>
                    <h2>Competitors and sources</h2>
                    <small>
                        {demo
                            ? 'These examples are invented for the demo.'
                            : 'Review the excerpts before relying on AI interpretations. Follow the links for full context.'}
                    </small>
                    {profiles.map((p) => (
                        <div className="profile" key={p.website}>
                            <h3>{p.name}</h3>
                            <p>{p.overview}</p>
                            <p>{data.competitors?.find((c) => c.website === p.website)?.reason}</p>
                            <p>
                                Funding · {p.funding} &nbsp; Technology ·{' '}
                                {p.techStack.join(', ') || 'Unknown'}
                            </p>
                            {!!p.strengths.length && (
                                <>
                                    <strong>Strengths</strong>
                                    {list(p.strengths)}
                                </>
                            )}
                            {!!p.weaknesses.length && (
                                <>
                                    <strong>Limitations</strong>
                                    {list(p.weaknesses)}
                                </>
                            )}
                            {p.sources?.map((s, i) => (
                                <blockquote key={i}>
                                    {demo || !/^https?:\/\//i.test(s.url) ? (
                                        s.title
                                    ) : (
                                        <a href={s.url} target="_blank" rel="noreferrer">
                                            {s.title} ↗<small>{s.url}</small>
                                        </a>
                                    )}
                                    <p>{s.excerpt}</p>
                                </blockquote>
                            ))}
                        </div>
                    ))}
                </section>
            )}
        </article>
    );
}
