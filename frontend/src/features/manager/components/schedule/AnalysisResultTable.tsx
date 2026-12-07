import React from 'react';
// import { PREDEFINED_CONSTRAINTS } from '../../constants/schedule.constants';
import type { ConstraintAnalysis, ScoreAnalysis } from '../../types/schedule.types';
import { useTranslation } from 'react-i18next';
import { BadgeCheck } from 'lucide-react';

interface AnalysisResultTableProps {
  analysisData: ScoreAnalysis<string> | null;
  isAnalysisVisible: boolean;
}

const isScoreZero = (score: any): boolean => {
  if (!score) return true;
  if (typeof score === 'number') {
    return score === 0;
  }

  if (typeof score === 'string') {
    const parts = score.split('/');
    return parts.every((part) => {
      const num = parseInt(part.replace(/[^0-9-]/g, ''), 10);
      return isNaN(num) || num === 0;
    });
  }

  const hard = score.hardScore !== undefined ? score.hardScore : score.hard || 0;
  const medium = score.mediumScore !== undefined ? score.mediumScore : score.medium || 0;
  const soft = score.softScore !== undefined ? score.softScore : score.soft || 0;
  return hard === 0 && medium === 0 && soft === 0;
};

const analyzeScore = (constraint: ConstraintAnalysis) => {
  const score: any = constraint.score;
  const weight: any = constraint.weight;

  const scoreParts = score.split('/');

  if (typeof weight === 'string') {
    const weightParts = weight.split('/');
    const hard = parseInt(weightParts[0].replace(/[^0-9-]/g, ''), 10) || 0;
    if (hard !== 0)
      return { type: 'HARD', score: parseInt(scoreParts[0].replace(/[^0-9-]/g, ''), 10) || 0 };

    const medium = parseInt(weightParts[1].replace(/[^0-9-]/g, ''), 10) || 0;
    if (medium !== 0)
      return { type: 'MEDIUM', score: parseInt(scoreParts[1].replace(/[^0-9-]/g, ''), 10) || 0 };

    const soft = parseInt(weightParts[2].replace(/[^0-9-]/g, ''), 10) || 0;
    if (soft !== 0)
      return { type: 'SOFT', score: parseInt(scoreParts[2].replace(/[^0-9-]/g, ''), 10) || 0 };
  }

  return null;
};

export const AnalysisResultTable: React.FC<AnalysisResultTableProps> = ({
  analysisData,
  isAnalysisVisible,
}) => {
  const { t } = useTranslation();

  if (!isAnalysisVisible || !analysisData) return null;
  const { constraints } = analysisData;
  const constraintMap = new Map(
    constraints.map((constraint: ConstraintAnalysis) => [
      constraint.name || 'Unknown constraint',
      constraint,
    ])
  );

  return (
    <div id="analysisResult" className="analysis-box mt-3 pt-3 border-top">
      <h3>{t('manager.schedule.processBar.analysis.title')}</h3>
      <div className="table-container">
        <table className="data-table mt-2">
          <thead>
            <tr>
              <th>{t('manager.schedule.processBar.analysis.constraintName')}</th>
              <th>{t('manager.schedule.processBar.analysis.status')}</th>
              <th>{t('manager.schedule.processBar.analysis.violationCount')}</th>
              <th>{t('manager.schedule.processBar.analysis.scoreImpact')}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from(constraintMap.keys()).map((name, index) => {
              const matchedApiC = constraintMap.get(name);
              let scoreVal = '0hard/0medium/0soft';
              let isZero = true;
              const analyzed = matchedApiC ? analyzeScore(matchedApiC) : null;
              const type = analyzed?.type;
              const score =
                Number(analyzed?.score) < 0 ? 0 - Number(analyzed?.score) : analyzed?.score;

              if (matchedApiC) {
                scoreVal = matchedApiC.score;
                isZero = isScoreZero(matchedApiC.score);
              }

              return (
                <tr key={index}>
                  <td>
                    <strong>{t(`manager.schedule.constraints.${name}`, name)}</strong>
                    <br />
                    <small className="text-muted" style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                      {type || 'Unknown type'}
                    </small>
                  </td>
                  <td>
                    {isZero ? (
                      <span
                        style={{ color: 'var(--success)', fontWeight: 500 }}
                        className="text-nowrap"
                      >
                        {t('manager.schedule.processBar.analysis.satisfied')}{' '}
                        <BadgeCheck size={18} />
                      </span>
                    ) : type === 'HARD' ? (
                      <span style={{ color: 'var(--th-error)', fontWeight: 500 }}>
                        {t('manager.schedule.processBar.analysis.violated')}
                      </span>
                    ) : type === 'MEDIUM' ? (
                      <span style={{ color: 'var(--th-warning)', fontWeight: 500 }}>
                        {t('manager.schedule.processBar.analysis.violated')}
                      </span>
                    ) : type === 'SOFT' ? (
                      <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                        {t('manager.schedule.processBar.analysis.rewarded')}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--th-warning)', fontWeight: 500 }}>
                        {t('manager.schedule.processBar.analysis.warning')}
                      </span>
                    )}
                  </td>
                  <td>{score}</td>
                  <td
                    style={{
                      color: isZero
                        ? 'inherit'
                        : type === 'HARD'
                          ? 'var(--th-error)'
                          : 'var(--th-warning)',
                      fontWeight: isZero ? 'normal' : 'bold',
                    }}
                  >
                    {scoreVal}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AnalysisResultTable;
