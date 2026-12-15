type StatCardProps = {
  title: string;
  value: string;
  description: string;
  icon: string;
};

function statCard({
  title,
  value,
  description,
  icon,
}: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>

      <h2>{value}</h2>

      <p>{description}</p>
    </div>
  );
}

export default statCard;