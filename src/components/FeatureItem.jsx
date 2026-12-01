export default function FeatureItem({ icon: Icon, title, description }) {
  return (
    <li className="feature">
      <span className="feature__icon" aria-hidden="true">
        <Icon size={26} strokeWidth={1.9} />
      </span>
      <div className="feature__body">
        <p className="feature__title">{title}</p>
        <p className="feature__text">{description}</p>
      </div>
    </li>
  );
}
