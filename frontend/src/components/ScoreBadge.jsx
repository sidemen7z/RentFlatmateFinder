export default function ScoreBadge({ score, size = 'md' }) {
  const getScoreClass = () => {
    if (score >= 70) return 'score-high';
    if (score >= 40) return 'score-medium';
    return 'score-low';
  };

  const sizeStyles = {
    sm: { width: 40, height: 40, fontSize: '0.9rem' },
    md: { width: 56, height: 56, fontSize: '1.2rem' },
    lg: { width: 72, height: 72, fontSize: '1.6rem' },
  };

  return (
    <div
      className={`score-badge ${getScoreClass()}`}
      style={{
        ...sizeStyles[size],
        animation: 'scoreCount 0.6s ease-out',
      }}
      title={`Compatibility Score: ${score}/100`}
    >
      {score}
    </div>
  );
}
