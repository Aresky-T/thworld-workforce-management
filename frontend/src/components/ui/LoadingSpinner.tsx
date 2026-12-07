interface LoadingSpinnerProps {
  fullPage?: boolean;
}

export const LoadingSpinner = ({ fullPage = true }: LoadingSpinnerProps) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: fullPage ? '100vh' : '300px',
        width: '100%',
        background: fullPage ? 'var(--wfm-bg-gradient)' : 'transparent',
        color: 'var(--wfm-text)',
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '60px',
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Glow effect */}
        <div
          style={{
            position: 'absolute',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            background: 'var(--wfm-glow)',
            filter: 'blur(12px)',
            animation: 'wfm-pulse 2s infinite ease-in-out',
          }}
        />

        {/* Spinner outer ring */}
        <div
          className="wfm-spinner"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            border: '3px solid var(--wfm-ring-track)',
            borderTopColor: 'var(--wfm-primary)',
            borderRightColor: 'var(--wfm-primary)',
          }}
        />
      </div>

      <h2
        style={{
          marginTop: '1rem',
          fontSize: '1rem',
          fontWeight: 600,
          letterSpacing: '0.05em',
          background: 'var(--wfm-text-gradient)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          animation: 'wfm-pulse 2s infinite ease-in-out',
        }}
      >
        Đang tải...
      </h2>
    </div>
  );
};

export default LoadingSpinner;
