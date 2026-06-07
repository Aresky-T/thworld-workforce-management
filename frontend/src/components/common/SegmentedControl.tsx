import React from 'react';

interface Option {
  value: string;
  label: string;
}

interface SegmentedControlProps {
  name: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  name,
  options,
  value,
  onChange,
}) => {
  return (
    <div
      className="segmented-control"
      style={{
        display: 'flex',
        background: '#f1f5f9',
        padding: '4px',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
      }}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="segment-item"
          style={{
            cursor: 'pointer',
            position: 'relative',
            marginBottom: 0,
          }}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            style={{
              position: 'absolute',
              opacity: 0,
              width: 0,
              height: 0,
            }}
          />
          <span
            className="segment-label"
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              fontSize: '0.85rem',
              fontWeight: 600,
              borderRadius: '8px',
              transition: 'all 0.2s ease-in-out',
              color: value === option.value ? '#4f46e5' : '#475569',
            }}
          >
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
};
export default SegmentedControl;
