import React from 'react';

const ModalTab: React.FC<{
  title?: string;
  description?: string;
  children?: React.ReactNode;
}> = ({ title, description, children }) => {
  return (
    <div>
      {title && <span className="fw-semibold d-block mb-3">{title}</span>}
      {description && <p className="text-muted text-sm mb-3">{description}</p>}
      {children}
    </div>
  );
};

export default ModalTab;
