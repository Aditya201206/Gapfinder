'use client';
import { useWidgetSDK, useTheme } from '@nitrostack/widgets';
import Report from '../../components/Report';

export default function PipelineProgressWidget() {
    const { getToolOutput } = useWidgetSDK();
    const theme = useTheme();
    const raw = getToolOutput<any>();
    const value = raw?.result ?? raw;
    if (!value) return <p role="status">Waiting for research results…</p>;
    const data = value.gaps
        ? { marketGaps: value }
        : value.dimensionScores
          ? { innovationScores: value }
          : value.executiveSummary
            ? { report: value }
            : value;
    return (
        <div className={theme === 'dark' ? 'night' : ''}>
            <Report data={data} />
        </div>
    );
}
