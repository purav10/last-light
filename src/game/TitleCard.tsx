export function TitleCard({ onBegin }: { onBegin: () => void }) {
  return (
    <section className="title">
      <h1>Last Light</h1>
      <p className="pitch">Five places keep this village alive. The people who run them will tell you everything is fine.</p>
      <p>Decide what to pay for, visit one place a day, and keep the village working for 30 days.</p>
      <button className="primary" autoFocus onClick={onBegin}>Become mayor</button>
      <small>About three minutes. Everyone gets the same village today.</small>
    </section>
  );
}
