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
  className?: string;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  name,
  options,
  value,
  onChange,
  className = '',
}) => {
  return (
    <div
      role="radiogroup"
      className={`segmented-control ${className}`.trim()}
      data-ignore-readonly="true"
    >
      {options.map((option) => (
        <label key={option.value} className="segment-item">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className="segment-label" title={option.label}>
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
};

export default SegmentedControl;
