import React from 'react';
import { PREDEFINED_CONSTRAINTS } from '../../constants/schedule.constants';
import type { ScoreAnalysis } from '../../types/schedule.types';

interface AnalysisResultTableProps {
  analysisData: ScoreAnalysis | null;
  isAnalysisVisible: boolean;
}

export const AnalysisResultTable: React.FC<AnalysisResultTableProps> = ({
  analysisData,
  isAnalysisVisible,
}) => {
  if (!isAnalysisVisible || !analysisData) return null;

  return (
    <div id="analysisResult" className="analysis-box mt-3 pt-3 border-top">
      <h3>Phân tích Điểm số tối ưu</h3>
      <div className="table-container">
        <table className="data-table mt-2">
          <thead>
            <tr>
              <th>Tên ràng buộc</th>
              <th>Trạng thái</th>
              <th>Số lần vi phạm/khớp</th>
              <th>Điểm số ảnh hưởng</th>
            </tr>
          </thead>
          <tbody>
            {PREDEFINED_CONSTRAINTS.map((def, index) => {
              const matchedApiC = (analysisData.constraints || []).find(
                (c: any) =>
                  c.name === def.name ||
                  (c.constraintRef && c.constraintRef.constraintName === def.name)
              ) as any;

              let scoreVal = '0hard/0soft';
              let isZero = true;
              let matchCount: any = '0';

              if (matchedApiC) {
                scoreVal =
                  typeof matchedApiC.score === 'string'
                    ? matchedApiC.score
                    : `${matchedApiC.score?.hardScore || 0}hard/${
                        matchedApiC.score?.softScore || 0
                      }soft`;
                isZero = scoreVal === '0hard/0soft' || scoreVal === '0';
                matchCount =
                  matchedApiC.matchCount !== undefined
                    ? matchedApiC.matchCount
                    : isZero
                    ? '0'
                    : 'N/A';
              }

              return (
                <tr key={index}>
                  <td>
                    <strong>{def.name}</strong>
                    <br />
                    <small
                      className="text-muted"
                      style={{ fontSize: '0.8rem', opacity: 0.7 }}
                    >
                      {def.type}
                    </small>
                  </td>
                  <td>
                    {isZero ? (
                      <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                        Satisfied ✅
                      </span>
                    ) : def.type === 'HARD' ? (
                      <span style={{ color: 'var(--error)', fontWeight: 500 }}>
                        Violated 🔴
                      </span>
                    ) : def.isReward ? (
                      <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                        Rewarded 🟢
                      </span>
                    ) : (
                      <span style={{ color: 'var(--warning)', fontWeight: 500 }}>
                        Warning ⚠️
                      </span>
                    )}
                  </td>
                  <td>{matchCount}</td>
                  <td
                    style={{
                      color: isZero
                        ? 'inherit'
                        : def.type === 'HARD'
                        ? 'var(--error)'
                        : 'var(--warning)',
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
